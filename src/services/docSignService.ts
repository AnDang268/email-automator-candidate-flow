/**
 * 🖋️ DocSign Service
 *
 * Manages e-Signature workflows: drafting, signing, and auditing.
 * Aligned with docsign_wiki_integration.md
 */

import { supabase } from "@/integrations/supabase/client";
import { BaseService } from "./core/BaseService";
import { logger } from "@/utils/logger";
import type { ServiceResult } from "./core/interfaces";

export type DocSignStatus =
  | "draft"
  | "pending"
  | "in_progress"
  | "completed"
  | "rejected"
  | "expired";
export type SignerStatus = "pending" | "viewed" | "signed" | "declined";

export interface DocSignSigner {
  id: string;
  document_id: string;
  signer_name: string;
  signer_role: string;
  signer_email: string;
  signer_order: number;
  status: SignerStatus;
  signed_at: string | null;
  signature_data?: string;
  signature_url?: string;
  token?: string;
}

export interface DocSignTemplate {
  id: string;
  name: string;
  category: string;
  description?: string;
  content_html: string;
  field_definitions: any[];
  is_active: boolean;
  is_system: boolean;
  context_tags: string[];
  created_at: string;
}

export interface DocSignDocument {
  id: string;
  title: string;
  doc_number?: string;
  subject?: string;
  recipients?: string;
  category: string;
  content_html?: string;
  status: DocSignStatus;
  wiki_published: boolean;
  expiry_date?: string;
  completed_at?: string;
  is_pdf_doc?: boolean;
  pdf_url?: string;
  is_raw_html?: boolean; // Content is a raw HTML import (e.g. Google Sheets), skip KTT template wrapper
  attachment_urls?: string[];
  attachment_paths?: string[];
  template_id?: string;
  filled_data?: any;
  created_at: string;
  signing_config?: {
    require_scroll?: boolean;
    require_consent?: boolean;
    allowed_methods?: string[];
    orientation?: "portrait" | "landscape";
    show_header?: boolean;
    show_title?: boolean;
    show_recipients?: boolean;
    show_footer_noi_nhan?: boolean;
    show_pagination?: boolean;
    show_signer_block?: boolean;
  };
  signers: DocSignSigner[];
}

export class DocSignService extends BaseService {
  private static instance: DocSignService;

  constructor() {
    super("DocSignService");
  }

  static getInstance(): DocSignService {
    if (!DocSignService.instance) {
      DocSignService.instance = new DocSignService();
    }
    return DocSignService.instance;
  }

  /**
   * Create a new document in drafting state
   */
  async createDocument(data: any): Promise<ServiceResult<DocSignDocument>> {
    return this.execute(
      async () => {
        const {
          data: { user },
        } = await supabase.auth.getUser();
        if (!user) throw new Error("Unauthorized");

        const { data: results, error } = await supabase
          .from("docsign_documents")
          .insert({
            ...data,
            status: "draft",
            created_by: user.id,
            updated_by: user.id,
          })
          .select();

        if (error) throw error;
        const doc = results?.[0];
        if (!doc) throw new Error("Không thể tạo tài liệu");

        await this.logEvent(doc.id, "CREATED", "Tài liệu được tạo mới");

        return doc as DocSignDocument;
      },
      "createDocument",
      { title: data.title },
    );
  }

  /**
   * Add signers for a document
   */
  async addSigners(
    documentId: string,
    signers: Partial<DocSignSigner>[],
  ): Promise<ServiceResult<void>> {
    return this.execute(
      async () => {
        const payload = signers.map((s, index) => ({
          ...s,
          document_id: documentId,
          signer_order: s.signer_order ?? index + 1,
          status: "pending",
          token: crypto.randomUUID(), // Generate unique sign link
        }));

        const { error } = await supabase
          .from("docsign_signers")
          .insert(payload);

        if (error) throw error;

        await this.logEvent(documentId, "SENT", "Thiết lập danh sách người ký");
      },
      "addSigners",
      { documentId, count: signers.length },
    );
  }

  /**
   * Update an existing document
   */
  async updateDocument(
    documentId: string,
    updates: any,
  ): Promise<ServiceResult<DocSignDocument>> {
    return this.execute(
      async () => {
        const {
          data: { user },
        } = await supabase.auth.getUser();
        if (!user) throw new Error("Unauthorized");

        const { data: results, error } = await supabase
          .from("docsign_documents")
          .update({
            ...updates,
            updated_by: user.id,
            updated_at: new Date().toISOString(),
          })
          .eq("id", documentId)
          .select();

        if (error) throw error;
        const doc = results?.[0];
        if (!doc) throw new Error("Không thể cập nhật tài liệu");

        await this.logEvent(
          documentId,
          "UPDATED",
          "Cập nhật nội dung tài liệu",
        );

        return doc as DocSignDocument;
      },
      "updateDocument",
      { documentId },
    );
  }

  /**
   * Update signers for a document (replace existing ones)
   */
  async updateSigners(
    documentId: string,
    signers: Partial<DocSignSigner>[],
  ): Promise<ServiceResult<void>> {
    return this.execute(
      async () => {
        // 1. Identify signers to keep (those with IDs)
        const incomingIds = signers
          .map((s) => s.id)
          .filter(Boolean) as string[];

        // 2. Delete signers that are no longer in the list for this document
        if (incomingIds.length > 0) {
          const { error: deleteError } = await supabase
            .from("docsign_signers")
            .delete()
            .eq("document_id", documentId)
            .not("id", "in", `(${incomingIds.join(",")})`);
          if (deleteError) throw deleteError;
        } else {
          // If no IDs provided, we assume either a fresh list or we delete all if intended
          // To be safe, we only delete if the document already has signers we want to replace
          const { error: deleteError } = await supabase
            .from("docsign_signers")
            .delete()
            .eq("document_id", documentId);
          if (deleteError) throw deleteError;
        }

        // 3. Separate signers into inserts and updates to avoid Supabase bulk operation key mismatch
        const payload = signers.map((s, index) => ({
          ...s,
          document_id: documentId,
          signer_order: s.signer_order ?? index + 1,
          token: s.token || crypto.randomUUID(),
          status: s.status || "pending",
        }));

        const signersToInsert = payload.filter((s) => !s.id);
        const signersToUpdate = payload.filter((s) => !!s.id);

        if (signersToInsert.length > 0) {
          const insertPayload = signersToInsert.map((s) => {
            const { id, ...rest } = s;
            return rest;
          });
          const { error: insertError } = await supabase
            .from("docsign_signers")
            .insert(insertPayload);
          if (insertError) throw insertError;
        }

        if (signersToUpdate.length > 0) {
          const { error: updateError } = await supabase
            .from("docsign_signers")
            .upsert(signersToUpdate, { onConflict: "id" });
          if (updateError) throw updateError;
        }

        await this.logEvent(
          documentId,
          "UPDATED",
          "Cập nhật danh sách người ký",
        );
      },
      "updateSigners",
      { documentId, count: signers.length },
    );
  }

  /**
   * Update and Submit to Sign (Ready for recipients)
   */
  async submitToSign(
    documentId: string,
    updates: any,
  ): Promise<ServiceResult<void>> {
    return this.execute(
      async () => {
        const { error } = await supabase
          .from("docsign_documents")
          .update({
            ...updates,
            status: "pending",
            updated_at: new Date().toISOString(),
          })
          .eq("id", documentId);

        if (error) throw error;

        await this.logEvent(documentId, "SENT", "Bắt đầu quy trình trình ký");
      },
      "submitToSign",
      { documentId },
    );
  }

  /**
   * Record a signature
   */
  async signDocument(
    documentId: string,
    signerId: string,
    sigData: { method: string; signature: string; consent: boolean },
  ): Promise<ServiceResult<void>> {
    return this.execute(
      async () => {
        // Record the signature
        const { error: signerError } = await supabase
          .from("docsign_signers")
          .update({
            status: "signed",
            method: sigData.method,
            signature_data: sigData.signature,
            consent_given: sigData.consent,
            signed_at: new Date().toISOString(),
            ip_address: "client-ip", // Should be handled by backend or headers
            user_agent: navigator.userAgent,
          })
          .eq("id", signerId);

        if (signerError) throw signerError;

        await this.logEvent(
          documentId,
          "SIGNED",
          `Ký duyệt bởi ID: ${signerId}`,
        );

        // Check if all signers completed
        const { data: signers } = await supabase
          .from("docsign_signers")
          .select("status")
          .eq("document_id", documentId);

        const allSigned = signers?.every((s) => s.status === "signed");

        if (allSigned) {
          // 1. Update Document status
          const { data: updateRes } = await supabase
            .from("docsign_documents")
            .update({
              status: "completed",
              completed_at: new Date().toISOString(),
            })
            .eq("id", documentId)
            .select("auto_publish");

          const docData = updateRes?.[0];

          await this.logEvent(
            documentId,
            "COMPLETED",
            "Tài liệu đã hoàn tất tất cả chữ ký",
          );

          // 2. Perform Auto-Publish if enabled
          if (docData?.auto_publish) {
            const { error: publishError } = await supabase
              .from("company_wiki_posts")
              .update({
                is_public: true,
                published_at: new Date().toISOString(),
                summary: `Văn bản đã ban hành: ${documentId.substring(0, 8)}`, // Update summary for public view
              })
              .eq("docsign_id", documentId);

            if (!publishError) {
              await this.logEvent(
                documentId,
                "PUBLISHED",
                "Tự động công khai lên Wiki",
              );
              // Clear public wiki cache if in browser context
              if (typeof window !== "undefined") {
                window.sessionStorage.removeItem("wiki-cache");
              }
            }
          }
        }
      },
      "signDocument",
      { documentId, signerId },
    );
  }

  /**
   * Helper: Log audit events
   */
  private async logEvent(
    documentId: string,
    eventType: string,
    message: string,
  ): Promise<void> {
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      await supabase.from("docsign_audit_logs").insert({
        document_id: documentId,
        event_type: eventType,
        actor_id: user?.id,
        actor_name: user?.email,
        metadata: { message },
      });
    } catch (e) {
      logger.warn("Failed to log audit event", "DocSignService", { error: e });
    }
  }

  /**
   * Get all DocSign documents (Admin)
   */
  async getDocuments(limit = 50): Promise<ServiceResult<DocSignDocument[]>> {
    return this.execute(async () => {
      const { data, error } = await supabase
        .from("docsign_documents")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(limit);

      if (error) throw error;
      return data as DocSignDocument[];
    }, "getDocuments");
  }

  /**
   * Get a single document with its signers
   */
  async getDocumentById(id: string): Promise<ServiceResult<DocSignDocument>> {
    return this.execute(
      async () => {
        const { data: results, error } = await supabase
          .from("docsign_documents")
          .select(
            `
            *,
            signers:docsign_signers(*)
          `,
          )
          .eq("id", id);

        if (error) throw error;
        const item = results?.[0];
        if (!item) throw new Error("Không tìm thấy tài liệu");
        return item as DocSignDocument;
      },
      "getDocumentById",
      { id },
    );
  }

  /**
   * Alias for getDocumentById for compatibility
   */
  async getDocument(id: string): Promise<DocSignDocument | null> {
    const result = await this.getDocumentById(id);
    return result.success ? result.data! : null;
  }

  // --- Template Methods ---

  /**
   * Get all active templates
   */
  async getTemplates(
    category?: string,
    contextTag?: string,
  ): Promise<ServiceResult<DocSignTemplate[]>> {
    return this.execute(
      async () => {
        let query = supabase
          .from("docsign_templates")
          .select("*")
          .eq("is_active", true)
          .order("name");

        if (category) query = query.eq("category", category);
        if (contextTag) query = query.contains("context_tags", [contextTag]);

        const { data, error } = await query;
        if (error) throw error;
        return data as DocSignTemplate[];
      },
      "getTemplates",
      { category, contextTag },
    );
  }

  /**
   * Get template by ID
   */
  async getTemplateById(id: string): Promise<ServiceResult<DocSignTemplate>> {
    return this.execute(
      async () => {
        const { data: results, error } = await supabase
          .from("docsign_templates")
          .select("*")
          .eq("id", id);

        if (error) throw error;
        const item = results?.[0];
        if (!item) throw new Error("Không tìm thấy mẫu");
        return item as DocSignTemplate;
      },
      "getTemplateById",
      { id },
    );
  }

  /**
   * Create a new template (Admin)
   */
  async createTemplate(
    data: Partial<DocSignTemplate>,
  ): Promise<ServiceResult<DocSignTemplate>> {
    return this.execute(
      async () => {
        const {
          data: { user },
        } = await supabase.auth.getUser();
        if (!user) throw new Error("Unauthorized");

        const { data: results, error } = await supabase
          .from("docsign_templates")
          .insert({
            ...data,
            created_by: user.id,
          })
          .select();

        if (error) throw error;
        const template = results?.[0];
        if (!template) throw new Error("Không thể tạo mẫu");
        return template as DocSignTemplate;
      },
      "createTemplate",
      { name: data.name },
    );
  }

  /**
   * Update template (Admin)
   */
  async updateTemplate(
    id: string,
    updates: Partial<DocSignTemplate>,
  ): Promise<ServiceResult<DocSignTemplate>> {
    return this.execute(
      async () => {
        const { data: results, error } = await supabase
          .from("docsign_templates")
          .update({
            ...updates,
            updated_at: new Date().toISOString(),
          })
          .eq("id", id)
          .select();

        if (error) throw error;
        const template = results?.[0];
        if (!template) throw new Error("Không thể cập nhật mẫu");
        return template as DocSignTemplate;
      },
      "updateTemplate",
      { id },
    );
  }

  /**
   * Delete template (Admin)
   */
  async deleteTemplate(id: string): Promise<ServiceResult<void>> {
    return this.execute(
      async () => {
        const { error } = await supabase
          .from("docsign_templates")
          .delete()
          .eq("id", id);

        if (error) throw error;
      },
      "deleteTemplate",
      { id },
    );
  }

  /**
   * Create a document instance from a template
   */
  async createFromTemplate(
    templateId: string,
    filledData: any,
    meta: { title: string; category?: string; signers?: any[] },
  ): Promise<ServiceResult<DocSignDocument>> {
    return this.execute(
      async () => {
        const {
          data: { user },
        } = await supabase.auth.getUser();
        if (!user) throw new Error("Unauthorized");

        // 1. Get template content
        const { data: tResults, error: tError } = await supabase
          .from("docsign_templates")
          .select("content_html")
          .eq("id", templateId);

        const template = tResults?.[0];
        if (tError || !template)
          throw tError || new Error("Không tìm thấy mẫu");

        // 2. Simple Merge: Replace {{key}} with value
        let mergedHtml = template.content_html;
        Object.entries(filledData).forEach(([key, value]) => {
          // Robust regex to match {{key}} with optional spaces: {{ key }}
          const regex = new RegExp(
            `\\{\\{\\s*${key.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\s*\\}\\}`,
            "g",
          );
          mergedHtml = mergedHtml.replace(regex, String(value || ""));
        });

        // 3. Create document
        const { data: dResults, error: dError } = await supabase
          .from("docsign_documents")
          .insert({
            title: meta.title,
            category: meta.category || "announcement",
            content_html: mergedHtml,
            template_id: templateId,
            filled_data: filledData,
            status: "draft",
            created_by: user.id,
            updated_by: user.id,
          })
          .select();

        if (dError) throw dError;
        const doc = dResults?.[0];
        if (!doc) throw new Error("Không thể tạo tài liệu từ mẫu");

        // 4. Add signers if provided
        if (meta.signers && meta.signers.length > 0) {
          await this.addSigners(doc.id, meta.signers);
        }

        await this.logEvent(
          doc.id,
          "CREATED",
          `Tài liệu được tạo từ mẫu ID: ${templateId}`,
        );

        return doc as DocSignDocument;
      },
      "createFromTemplate",
      { templateId, title: meta.title },
    );
  }
}

const docSignServiceInstance = DocSignService.getInstance();
export { docSignServiceInstance as docSignService };
