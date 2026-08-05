/**
 * 📚 Wiki Portal Service
 *
 * Manages company wiki posts, policies, and announcements
 * - Public access (no authentication required)
 * - Admin CRUD operations
 * - File upload to Supabase Storage
 * - View tracking and analytics
 */

import { supabase } from "@/integrations/supabase/client";
import { BaseService } from "./core/BaseService";
import { logger } from "@/utils/logger";
import type { ServiceResult } from "./core/interfaces";

export type WikiCategory =
  | "policy"
  | "regulation"
  | "announcement"
  | "guide"
  | "benefit"
  | "handbook"
  | "faq"
  | "decision"
  | "general";

export interface WikiPost {
  id: string;
  title: string;
  slug: string;
  summary?: string;
  content: Record<string, unknown>; // Tiptap JSON or simple structure
  content_html?: string;
  category: WikiCategory;
  tags?: string[];
  icon_emoji?: string;
  author_name?: string;

  // Attachments
  pdf_url?: string;
  pdf_storage_path?: string;
  attachment_urls?: string[];
  attachment_paths?: string[];
  cover_image_url?: string;

  // Publishing
  is_public: boolean;
  is_featured: boolean;
  is_important: boolean;
  published_at?: string;
  effective_date?: string;
  expiry_date?: string;

  // Security
  allow_download: boolean;
  watermark_enabled: boolean;
  require_acknowledge: boolean;
  view_count_public: number;
  view_count_internal: number;

  // Versioning
  version: number;
  previous_version_id?: string;
  revision_notes?: string;

  // DocSign Integration
  docsign_id?: string;

  // Audit
  created_by?: string;
  updated_by?: string;
  created_at: string;
  updated_at: string;
}

export interface CreateWikiPostInput {
  title: string;
  summary?: string | null;
  content: Record<string, unknown>;
  content_html?: string | null;
  category: WikiCategory;
  tags?: string[] | null;
  icon_emoji?: string;
  is_public?: boolean;
  is_featured?: boolean;
  is_important?: boolean;
  effective_date?: string | null;
  expiry_date?: string | null;
  allow_download?: boolean;
  require_acknowledge?: boolean;
  pdf_url?: string | null;
  cover_image_url?: string | null;
  published_at?: string | null;
  attachment_urls?: string[] | null;
  attachment_paths?: string[] | null;
  docsign_id?: string | null;
}

export interface WikiPostFilters {
  category?: WikiCategory;
  tags?: string[];
  is_featured?: boolean;
  search?: string;
}

export interface WikiAcknowledgmentDetail {
  id: string;
  post_id: string;
  post_title: string;
  user_id?: string;
  user_name?: string;
  user_email?: string;
  acknowledged_at: string;
  signature_data?: string;
  ip_address?: string;
  device_fingerprint?: string;
  browser?: string;
  os?: string;
  device_type?: string;
  is_anonymous: boolean;
}

export class WikiPortalService extends BaseService {
  private static instance: WikiPortalService;
  private readonly STORAGE_BUCKET = "company-documents";

  constructor() {
    super("WikiPortalService");
  }

  static getInstance(): WikiPortalService {
    if (!WikiPortalService.instance) {
      WikiPortalService.instance = new WikiPortalService();
    }
    return WikiPortalService.instance;
  }

  /**
   * Get public wiki posts (NO AUTHENTICATION REQUIRED)
   */
  async getPublicPosts(
    filters?: WikiPostFilters,
    limit = 50,
  ): Promise<ServiceResult<WikiPost[]>> {
    return this.execute(
      async () => {
        let query = supabase
          .from("company_wiki_posts")
          .select(
            `
            id,
            title,
            slug,
            summary,
            category,
            tags,
            icon_emoji,
            is_public,
            is_featured,
            is_important,
            published_at,
            expiry_date,
            require_acknowledge,
            pdf_url,
            pdf_storage_path,
            attachment_urls,
            attachment_paths,
            cover_image_url,
            docsign_id,
            created_at,
            updated_at
          `,
          )
          .eq("is_public", true)
          .not("published_at", "is", null)
          .lte("published_at", new Date().toISOString())
          .or(
            `expiry_date.is.null,expiry_date.gt.${new Date().toISOString().split("T")[0]}`,
          )
          .order("is_featured", { ascending: false })
          .order("published_at", { ascending: false })
          .limit(limit);

        // Apply filters
        if (filters?.category) {
          query = query.eq("category", filters.category);
        }

        if (filters?.is_featured !== undefined) {
          query = query.eq("is_featured", filters.is_featured);
        }

        if (filters?.tags && filters.tags.length > 0) {
          query = query.contains("tags", filters.tags);
        }

        if (filters?.search) {
          query = query.or(
            `title.ilike.%${filters.search}%,summary.ilike.%${filters.search}%`,
          );
        }

        const { data, error } = await query;
        if (error) throw error;

        logger.info("Fetched public wiki posts", "WikiPortalService", {
          count: data.length,
          filters,
        });

        return data as WikiPost[];
      },
      "getPublicPosts",
      { filters, limit },
    );
  }

  /**
   * Get wiki post by ID (PUBLIC ACCESS)
   */
  async getPostById(id: string): Promise<ServiceResult<WikiPost>> {
    return this.execute(
      async () => {
        const { data, error } = await supabase
          .from("company_wiki_posts")
          .select("*")
          .eq("id", id)
          .eq("is_public", true)
          .not("published_at", "is", null)
          .single();

        if (error) {
          if (error.code === "PGRST116") {
            throw new Error(
              "Không tìm thấy tài liệu này hoặc chưa được công khai",
            );
          }
          throw error;
        }

        // Increment view count
        const {
          data: { user },
        } = await supabase.auth.getUser();
        const isAuthenticated = !!user;

        await supabase.rpc("increment_wiki_view_count", {
          p_post_id: data.id,
          p_is_authenticated: isAuthenticated,
        });

        logger.info("Fetched wiki post by ID", "WikiPortalService", {
          postId: data.id,
          isAuthenticated,
        });

        return data as WikiPost;
      },
      "getPostById",
      { id },
    );
  }

  /**
   * Get wiki post by slug (PUBLIC ACCESS)
   */
  async getPostBySlug(slug: string): Promise<ServiceResult<WikiPost>> {
    return this.execute(
      async () => {
        const { data, error } = await supabase
          .from("company_wiki_posts")
          .select("*")
          .eq("slug", slug)
          .eq("is_public", true)
          .not("published_at", "is", null)
          .single();

        if (error) {
          if (error.code === "PGRST116") {
            throw new Error(
              "Không tìm thấy tài liệu này hoặc chưa được công khai",
            );
          }
          throw error;
        }

        // Increment view count
        const {
          data: { user },
        } = await supabase.auth.getUser();
        const isAuthenticated = !!user;

        await supabase.rpc("increment_wiki_view_count", {
          p_post_id: data.id,
          p_is_authenticated: isAuthenticated,
        });

        // Log view for analytics (optional)
        if (isAuthenticated && user) {
          await supabase.from("wiki_post_views").insert({
            post_id: data.id,
            user_id: user.id,
            is_authenticated: true,
          });
        }

        logger.info("Fetched wiki post by slug", "WikiPortalService", {
          slug,
          postId: data.id,
          isAuthenticated,
        });

        return data as WikiPost;
      },
      "getPostBySlug",
      { slug },
    );
  }

  /**
   * Get all posts (ADMIN ONLY)
   */
  async getAllPosts(limit = 100): Promise<ServiceResult<WikiPost[]>> {
    return this.execute(
      async () => {
        const { data, error } = await supabase
          .from("company_wiki_posts")
          .select("*")
          .order("created_at", { ascending: false })
          .limit(limit);

        if (error) throw error;

        return data as WikiPost[];
      },
      "getAllPosts",
      { limit },
    );
  }

  /**
   * Create wiki post (ADMIN ONLY)
   */
  async createPost(
    input: CreateWikiPostInput,
  ): Promise<ServiceResult<WikiPost>> {
    return this.execute(
      async () => {
        const {
          data: { user },
        } = await supabase.auth.getUser();
        if (!user) throw new Error("Unauthorized");

        const { data, error } = await supabase
          .from("company_wiki_posts")
          .insert({
            ...input,
            is_public: input.is_public ?? false,
            is_featured: input.is_featured ?? false,
            is_important: input.is_important ?? false,
            allow_download: input.allow_download ?? true,
            require_acknowledge: input.require_acknowledge ?? false,
            created_by: user.id,
            updated_by: user.id,
            published_at: input.is_public ? new Date().toISOString() : null,
          })
          .select()
          .single();

        if (error) throw error;

        logger.info("Created wiki post", "WikiPortalService", {
          postId: data.id,
          title: data.title,
          category: data.category,
        });

        return data as WikiPost;
      },
      "createPost",
      { title: input.title },
    );
  }

  /**
   * Update wiki post (ADMIN ONLY)
   */
  async updatePost(
    postId: string,
    updates: Partial<CreateWikiPostInput>,
  ): Promise<ServiceResult<WikiPost>> {
    return this.execute(
      async () => {
        const {
          data: { user },
        } = await supabase.auth.getUser();
        if (!user) throw new Error("Unauthorized");

        const { data, error } = await supabase
          .from("company_wiki_posts")
          .update({
            ...updates,
            updated_by: user.id,
            updated_at: new Date().toISOString(),
          })
          .eq("id", postId)
          .select()
          .single();

        if (error) throw error;

        logger.info("Updated wiki post", "WikiPortalService", {
          postId: data.id,
          title: data.title,
        });

        return data as WikiPost;
      },
      "updatePost",
      { postId },
    );
  }

  /**
   * Delete wiki post (ADMIN ONLY)
   */
  async deletePost(postId: string): Promise<ServiceResult<void>> {
    return this.execute(
      async () => {
        const { error } = await supabase
          .from("company_wiki_posts")
          .delete()
          .eq("id", postId);

        if (error) throw error;

        logger.info("Deleted wiki post", "WikiPortalService", { postId });
      },
      "deletePost",
      { postId },
    );
  }

  /**
   * Upload PDF document
   */
  async uploadPDF(
    file: File,
    postId?: string,
  ): Promise<ServiceResult<{ url: string; path: string }>> {
    return this.execute(
      async () => {
        const timestamp = Date.now();
        const sanitizedName = file.name.replace(/[^a-zA-Z0-9.-]/g, "_");
        const fileName = postId
          ? `${postId}/${timestamp}_${sanitizedName}`
          : `uploads/${timestamp}_${sanitizedName}`;

        const { error } = await supabase.storage
          .from(this.STORAGE_BUCKET)
          .upload(fileName, file, {
            cacheControl: "3600",
            upsert: false,
          });

        if (error) throw new Error(`Upload failed: ${error.message}`);

        const {
          data: { publicUrl },
        } = supabase.storage.from(this.STORAGE_BUCKET).getPublicUrl(fileName);

        logger.info("Uploaded PDF to storage", "WikiPortalService", {
          fileName,
          fileSize: file.size,
        });

        return {
          url: publicUrl,
          path: fileName,
        };
      },
      "uploadPDF",
      { fileName: file.name },
    );
  }

  /**
   * Upload cover image
   */
  async uploadCoverImage(
    file: File,
    postId?: string,
  ): Promise<ServiceResult<{ url: string; path: string }>> {
    return this.execute(
      async () => {
        const timestamp = Date.now();
        const sanitizedName = file.name.replace(/[^a-zA-Z0-9.-]/g, "_");
        const fileName = postId
          ? `${postId}/cover_${timestamp}_${sanitizedName}`
          : `covers/${timestamp}_${sanitizedName}`;

        const { error } = await supabase.storage
          .from(this.STORAGE_BUCKET)
          .upload(fileName, file, {
            cacheControl: "3600",
            upsert: false,
          });

        if (error) throw new Error(`Upload failed: ${error.message}`);

        const {
          data: { publicUrl },
        } = supabase.storage.from(this.STORAGE_BUCKET).getPublicUrl(fileName);

        return {
          url: publicUrl,
          path: fileName,
        };
      },
      "uploadCoverImage",
      { fileName: file.name },
    );
  }

  /**
   * Upload multiple attachments
   */
  async uploadAttachments(
    files: File[],
    postId?: string,
  ): Promise<ServiceResult<{ urls: string[]; paths: string[] }>> {
    return this.execute(
      async () => {
        const uploadedUrls: string[] = [];
        const uploadedPaths: string[] = [];

        for (const file of files) {
          const timestamp = Date.now();
          const sanitizedName = file.name.replace(/[^a-zA-Z0-9.-]/g, "_");
          const fileName = postId
            ? `${postId}/attachment_${timestamp}_${sanitizedName}`
            : `attachments/${timestamp}_${sanitizedName}`;

          const { error } = await supabase.storage
            .from(this.STORAGE_BUCKET)
            .upload(fileName, file, {
              cacheControl: "3600",
              upsert: false,
            });

          if (error) {
            logger.warn(`Failed to upload ${file.name}`, "WikiPortalService", {
              error: error.message,
            });
            continue; // Skip failed uploads
          }

          const {
            data: { publicUrl },
          } = supabase.storage.from(this.STORAGE_BUCKET).getPublicUrl(fileName);

          uploadedUrls.push(publicUrl);
          uploadedPaths.push(fileName);
        }

        if (uploadedUrls.length === 0) {
          throw new Error("All attachment uploads failed");
        }

        return {
          urls: uploadedUrls,
          paths: uploadedPaths,
        };
      },
      "uploadAttachments",
      { fileCount: files.length },
    );
  }

  /**
   * Delete file from storage
   */
  async deleteFile(path: string): Promise<ServiceResult<void>> {
    return this.execute(
      async () => {
        const { error } = await supabase.storage
          .from(this.STORAGE_BUCKET)
          .remove([path]);

        if (error) throw error;

        logger.info("Deleted file from storage", "WikiPortalService", { path });
      },
      "deleteFile",
      { path },
    );
  }

  /**
   * Acknowledge a policy (for require_acknowledge posts)
   * Supports both authenticated and anonymous users
   */
  async acknowledgePost(
    postId: string,
    deviceInfo?: {
      ip: string;
      fingerprint: string;
      browser?: string;
      os?: string;
      deviceType?: string;
    },
    signatureData?: string,
  ): Promise<ServiceResult<void>> {
    return this.execute(
      async () => {
        const {
          data: { user },
        } = await supabase.auth.getUser();

        const acknowledgment: any = {
          post_id: postId,
          acknowledged_at: new Date().toISOString(),
          signature_data: signatureData || null,
        };

        if (user) {
          // Authenticated user
          acknowledgment.user_id = user.id;
          acknowledgment.ip_address = deviceInfo?.ip || null;
          acknowledgment.user_agent = navigator.userAgent;
        } else {
          // Anonymous user - require device info
          if (!deviceInfo || !deviceInfo.ip || !deviceInfo.fingerprint) {
            throw new Error(
              "Device information required for anonymous acknowledgment",
            );
          }
          acknowledgment.user_id = null;
          acknowledgment.ip_address = deviceInfo.ip;
          acknowledgment.device_fingerprint = deviceInfo.fingerprint;
          acknowledgment.browser = deviceInfo.browser;
          acknowledgment.os = deviceInfo.os;
          acknowledgment.device_type = deviceInfo.deviceType;
          acknowledgment.user_agent = navigator.userAgent;
        }

        const { error } = await supabase
          .from("wiki_post_acknowledgments")
          .insert(acknowledgment);

        if (error && error.code !== "23505") {
          // Ignore duplicate key error
          throw error;
        }

        logger.info("Wiki post acknowledged", "WikiPortalService", {
          postId,
          userId: user?.id || "anonymous",
          ip: deviceInfo?.ip,
          hasSignature: !!signatureData,
        });
      },
      "acknowledgePost",
      { postId },
    );
  }

  /**
   * Check if user has acknowledged a post (authenticated or anonymous)
   */
  async hasAcknowledged(
    postId: string,
    deviceInfo?: { ip: string; fingerprint: string },
  ): Promise<ServiceResult<boolean>> {
    return this.execute(
      async () => {
        const {
          data: { user },
        } = await supabase.auth.getUser();

        if (user) {
          // Check authenticated user
          const { data, error } = await supabase
            .from("wiki_post_acknowledgments")
            .select("id")
            .eq("post_id", postId)
            .eq("user_id", user.id)
            .maybeSingle();

          if (error) throw error;
          return !!data;
        } else if (deviceInfo && deviceInfo.ip && deviceInfo.fingerprint) {
          // Check anonymous user via RPC function
          const { data, error } = await supabase.rpc(
            "check_anonymous_acknowledgment",
            {
              p_post_id: postId,
              p_ip_address: deviceInfo.ip,
              p_device_fingerprint: deviceInfo.fingerprint,
            },
          );

          if (error) throw error;
          return data || false;
        }

        return false;
      },
      "hasAcknowledged",
      { postId },
    );
  }

  /**
   * Get acknowledgment details including signature data
   */
  async getAcknowledgmentDetails(
    postId: string,
    deviceInfo?: { ip: string; fingerprint: string },
  ): Promise<
    ServiceResult<{ acknowledged_at: string; signature_data?: string } | null>
  > {
    return this.execute(
      async () => {
        const {
          data: { user },
        } = await supabase.auth.getUser();

        if (user) {
          // Get authenticated user acknowledgment
          const { data, error } = await supabase
            .from("wiki_post_acknowledgments")
            .select("acknowledged_at, signature_data")
            .eq("post_id", postId)
            .eq("user_id", user.id)
            .maybeSingle();

          if (error) throw error;
          return data;
        } else if (deviceInfo && deviceInfo.ip && deviceInfo.fingerprint) {
          // Get anonymous user acknowledgment
          const { data, error } = await supabase
            .from("wiki_post_acknowledgments")
            .select("acknowledged_at, signature_data")
            .eq("post_id", postId)
            .eq("ip_address", deviceInfo.ip)
            .eq("device_fingerprint", deviceInfo.fingerprint)
            .is("user_id", null)
            .maybeSingle();

          if (error) throw error;
          return data;
        }

        return null;
      },
      "getAcknowledgmentDetails",
      { postId },
    );
  }

  /**
   * Get all acknowledgments with signatures (Admin only)
   */
  async getAllAcknowledgments(
    postId?: string,
    limit = 100,
  ): Promise<ServiceResult<WikiAcknowledgmentDetail[]>> {
    return this.execute(
      async () => {
        let query = supabase
          .from("wiki_post_acknowledgments")
          .select(
            `
            id,
            post_id,
            user_id,
            acknowledged_at,
            signature_data,
            ip_address,
            device_fingerprint,
            browser,
            os,
            device_type,
            company_wiki_posts!fk_wiki_acknowledgment_post(title),
            profiles(full_name, email)
          `,
          )
          .order("acknowledged_at", { ascending: false });

        if (postId) {
          query = query.eq("post_id", postId);
        }

        query = query.limit(limit);

        const { data, error } = await query;

        if (error) throw error;

        return (data || []).map((ack: any) => ({
          id: ack.id,
          post_id: ack.post_id,
          post_title: ack.company_wiki_posts?.title || "Unknown Post",
          user_id: ack.user_id,
          user_name: ack.profiles?.full_name || null,
          user_email: ack.profiles?.email || null,
          acknowledged_at: ack.acknowledged_at,
          signature_data: ack.signature_data,
          ip_address: ack.ip_address,
          device_fingerprint: ack.device_fingerprint,
          browser: ack.browser,
          os: ack.os,
          device_type: ack.device_type,
          is_anonymous: !ack.user_id,
        }));
      },
      "getAllAcknowledgments",
      { postId, limit },
    );
  }

  /**
   * Get categories with post counts
   */
  async getCategoryCounts(): Promise<
    ServiceResult<Record<WikiCategory, number>>
  > {
    return this.execute(async () => {
      const { data, error } = await supabase
        .from("company_wiki_posts")
        .select("category")
        .eq("is_public", true)
        .not("published_at", "is", null);

      if (error) throw error;

      const counts: Record<string, number> = {};
      data.forEach((row: { category: string }) => {
        const category = row.category as string;
        counts[category] = (counts[category] || 0) + 1;
      });

      return counts as Record<WikiCategory, number>;
    }, "getCategoryCounts");
  }
}

// Export singleton instance
export const wikiPortalService = WikiPortalService.getInstance();
