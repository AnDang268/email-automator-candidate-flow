/**
 * 📝 Rich Text Editor Component
 *
 * TipTap-based WYSIWYG editor with:
 * - Text formatting (bold, italic, underline, strikethrough)
 * - Headings (H1-H6)
 * - Lists (bullet, numbered)
 * - Links
 * - Images (upload & insert)
 * - Text alignment
 * - Code blocks
 * - HTML source view
 */

import { useEditor, EditorContent, Extension } from "@tiptap/react";
import { useTranslation } from "react-i18next";
import StarterKit from "@tiptap/starter-kit";
import Image from "@tiptap/extension-image";
import Link from "@tiptap/extension-link";
import Underline from "@tiptap/extension-underline";
import TextAlign from "@tiptap/extension-text-align";
import { TextStyle } from "@tiptap/extension-text-style";
import { Color } from "@tiptap/extension-color";
import FontFamily from "@tiptap/extension-font-family";
import Highlight from "@tiptap/extension-highlight";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Bold,
  Italic,
  Underline as UnderlineIcon,
  Heading1,
  Heading2,
  Heading3,
  List,
  ListOrdered,
  AlignLeft,
  AlignCenter,
  AlignRight,
  Link as LinkIcon,
  Image as ImageIcon,
  Undo,
  Redo,
  FileCode,
  Highlighter,
} from "lucide-react";
import { useState, useEffect } from "react";
import { cn } from "@/lib/utils";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

// Custom Font Size Extension
const FontSize = Extension.create({
  name: "fontSize",
  addOptions() {
    return {
      types: ["textStyle"],
    };
  },
  addGlobalAttributes() {
    return [
      {
        types: this.options.types,
        attributes: {
          fontSize: {
            default: null,
            parseHTML: (element: HTMLElement) =>
              element.style.fontSize.replace("pt", ""),
            renderHTML: (attributes: Record<string, any>) => {
              if (!attributes.fontSize) {
                return {};
              }
              return {
                style: `font-size: ${attributes.fontSize}pt`,
              };
            },
          },
        },
      },
    ];
  },
  addCommands() {
    return {
      setFontSize:
        (fontSize: string) =>
        ({ chain }: { chain: () => any }) => {
          return chain().setMark("textStyle", { fontSize }).run();
        },
      unsetFontSize:
        () =>
        ({ chain }: { chain: () => any }) => {
          return chain()
            .setMark("textStyle", { fontSize: null })
            .removeEmptyTextStyle()
            .run();
        },
    } as any;
  },
});

interface RichTextEditorProps {
  content: string | object | any;
  onChange: (html: string) => void;
  placeholder?: string;
  minHeight?: string;
}

const FONT_FAMILIES = [
  { label: "Mặc định", value: "default" },
  { label: "Times New Roman", value: "Times New Roman" },
  { label: "Arial", value: "Arial" },
  { label: "Roboto", value: "Roboto" },
  { label: "Inter", value: "Inter" },
];

const FONT_SIZES = ["8", "10", "12", "14", "16", "18", "24", "36"];

const ExtendedImage = Image.extend({
  addAttributes() {
    return {
      ...this.parent?.(),
      alignment: {
        default: "inline",
        parseHTML: (element) => {
          const style = element.getAttribute("style") || "";
          if (style.includes("float: left")) return "float-left";
          if (style.includes("float: right")) return "float-right";
          if (style.includes("margin-left: auto") && style.includes("margin-right: auto")) return "block-center";
          return "inline";
        },
        renderHTML: (attributes) => {
          if (attributes.alignment === "block-center") {
            return { style: "display: block; margin-left: auto; margin-right: auto; margin-top: 10px; margin-bottom: 10px;" };
          }
          if (attributes.alignment === "float-left") {
            return { style: "float: left; margin-right: 15px; margin-bottom: 10px; display: inline;" };
          }
          if (attributes.alignment === "float-right") {
            return { style: "float: right; margin-left: 15px; margin-bottom: 10px; display: inline;" };
          }
          // default: inline-block
          return { style: "display: inline-block; vertical-align: bottom; margin: 5px;" };
        },
      },
    };
  },
});

export function RichTextEditor({
  content,
  onChange,
  minHeight = "400px",
}: RichTextEditorProps) {
  const { t } = useTranslation();
  const [showLinkDialog, setShowLinkDialog] = useState(false);
  const [linkUrl, setLinkUrl] = useState("");
  const [showImageDialog, setShowImageDialog] = useState(false);
  const [imageUrl, setImageUrl] = useState("");
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [showHtmlDialog, setShowHtmlDialog] = useState(false);
  const [htmlSource, setHtmlSource] = useState("");
  const { toast } = useToast();

  const editor = useEditor({
    extensions: [
      StarterKit,
      Underline,
      Link.configure({
        openOnClick: false,
        HTMLAttributes: {
          class: "text-blue-600 underline cursor-pointer",
        },
      }),
      ExtendedImage.configure({
        inline: true,
        allowBase64: true,
      }),
      TextAlign.configure({
        types: ["heading", "paragraph"],
      }),
      TextStyle,
      Color,
      FontFamily,
      FontSize,
      Highlight.configure({ multicolor: true }),
    ],
    content: content || "",
    onUpdate: ({ editor }) => {
      onChange(editor.getHTML());
    },
    onCreate: ({ editor }) => {
      if (content) {
        onChange(editor.getHTML());
      }
    },
    editorProps: {
      attributes: {
        class:
          "prose prose-sm sm:prose max-w-none focus:outline-none h-full p-6",
        style: `font-family: "Times New Roman", Times, serif; font-size: 12pt; line-height: 1.6; color: #111; height: 100%; min-height: ${minHeight};`,
      },
      handlePaste(view, event) {
        const items = event.clipboardData?.items;
        if (items) {
          for (let i = 0; i < items.length; i++) {
            const item = items[i];
            if (item.type.indexOf("image") !== -1) {
              const file = item.getAsFile();
              if (file) {
                (async () => {
                  try {
                    const fileExt = file.name ? file.name.split(".").pop() : "png";
                    const fileName = `${Date.now()}-${Math.random().toString(36).substring(7)}.${fileExt}`;
                    const filePath = `wiki-images/${fileName}`;

                    const { error } = await supabase.storage
                      .from("company-documents")
                      .upload(filePath, file, {
                        cacheControl: "3600",
                        upsert: false,
                      });

                    if (error) throw error;

                    const {
                      data: { publicUrl },
                    } = supabase.storage.from("company-documents").getPublicUrl(filePath);

                    const node = view.state.schema.nodes.image.create({ src: publicUrl });
                    const transaction = view.state.tr.replaceSelectionWith(node);
                    view.dispatch(transaction);

                    toast({
                      title: "Thành công",
                      description: "Đã tải lên hình ảnh từ clipboard",
                    });
                  } catch (err: any) {
                    console.error("Clipboard image upload error:", err);
                    toast({
                      title: "Lỗi tải ảnh",
                      description: err?.message || "Không thể tải lên hình ảnh từ clipboard",
                      variant: "destructive",
                    });
                  }
                })();
                return true;
              }
            }
          }
        }
        return false;
      },
      handleDrop(view, event, slice, moved) {
        const files = event.dataTransfer?.files;
        if (files && files.length > 0) {
          for (let i = 0; i < files.length; i++) {
            const file = files[i];
            if (file.type.indexOf("image") !== -1) {
              (async () => {
                try {
                  const fileExt = file.name ? file.name.split(".").pop() : "png";
                  const fileName = `${Date.now()}-${Math.random().toString(36).substring(7)}.${fileExt}`;
                  const filePath = `wiki-images/${fileName}`;

                  const { error } = await supabase.storage
                    .from("company-documents")
                    .upload(filePath, file, {
                      cacheControl: "3600",
                      upsert: false,
                    });

                  if (error) throw error;

                  const {
                    data: { publicUrl },
                  } = supabase.storage.from("company-documents").getPublicUrl(filePath);

                  const node = view.state.schema.nodes.image.create({ src: publicUrl });
                  const transaction = view.state.tr.replaceSelectionWith(node);
                  view.dispatch(transaction);

                  toast({
                    title: "Thành công",
                    description: "Đã tải lên hình ảnh kéo thả",
                  });
                } catch (err: any) {
                  console.error("Drag-drop image upload error:", err);
                  toast({
                    title: "Lỗi tải ảnh",
                    description: err?.message || "Không thể tải lên hình ảnh kéo thả",
                    variant: "destructive",
                  });
                }
              })();
              return true;
            }
          }
        }
        return false;
      }
    },
  });

  // Update editor content when the prop changes
  useEffect(() => {
    if (editor && typeof content === "string" && content !== editor.getHTML()) {
      editor.commands.setContent(content);
    }
  }, [content, editor]);

  if (!editor) {
    return null;
  }

  const handleAddLink = () => {
    if (linkUrl) {
      editor.chain().focus().setLink({ href: linkUrl }).run();
      setLinkUrl("");
      setShowLinkDialog(false);
    }
  };

  const handleImageFileSelect = async (
    e: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      toast({
        title: "Lỗi",
        description: "Chỉ chấp nhận file hình ảnh (JPG, PNG, GIF, WebP)",
        variant: "destructive",
      });
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      toast({
        title: "Lỗi",
        description: "Kích thước file tối đa 5MB",
        variant: "destructive",
      });
      return;
    }

    setImageFile(file);
  };

  const handleUploadAndInsertImage = async () => {
    if (!imageFile) {
      if (imageUrl) {
        editor.chain().focus().setImage({ src: imageUrl }).run();
        setImageUrl("");
        setShowImageDialog(false);
      }
      return;
    }

    setUploadingImage(true);

    try {
      const fileExt = imageFile.name.split(".").pop();
      const fileName = `${Date.now()}-${Math.random().toString(36).substring(7)}.${fileExt}`;
      const filePath = `wiki-images/${fileName}`;

      const { error } = await supabase.storage
        .from("company-documents")
        .upload(filePath, imageFile, {
          cacheControl: "3600",
          upsert: false,
        });

      if (error) throw error;

      const {
        data: { publicUrl },
      } = supabase.storage.from("company-documents").getPublicUrl(filePath);

      editor.chain().focus().setImage({ src: publicUrl }).run();

      toast({
        title: "Thành công",
        description: "Đã upload hình ảnh",
      });

      setImageFile(null);
      setImageUrl("");
      setShowImageDialog(false);
    } catch (error) {
      console.error("Image upload error:", error);
      toast({
        title: "Lỗi",
        description: "Không thể upload hình ảnh",
        variant: "destructive",
      });
    } finally {
      setUploadingImage(false);
    }
  };

  const handleViewHtml = () => {
    setHtmlSource(editor.getHTML());
    setShowHtmlDialog(true);
  };

  const handleUpdateFromHtml = () => {
    editor.commands.setContent(htmlSource);
    onChange(htmlSource);
    setShowHtmlDialog(false);
  };

  const ToolbarButton = ({
    onClick,
    isActive,
    icon: Icon,
    title,
    color,
  }: {
    onClick: () => void;
    isActive?: boolean;
    icon: any;
    title: string;
    color?: string;
  }) => (
    <Button
      variant="ghost"
      size="sm"
      onClick={onClick}
      className={cn("h-8 w-8 p-0", isActive && "bg-gray-200")}
      style={{ color }}
      title={title}
      type="button"
    >
      <Icon className="h-4 w-4" />
    </Button>
  );

  return (
    <div className="border rounded-lg overflow-hidden flex flex-col h-full">
      {/* Toolbar */}
      <div className="bg-gray-50 border-b p-2 flex flex-wrap gap-1 items-center">
        {/* Undo/Redo */}
        <ToolbarButton
          icon={Undo}
          onClick={() => editor.chain().focus().undo().run()}
          title="Hoàn tác"
        />
        <ToolbarButton
          icon={Redo}
          onClick={() => editor.chain().focus().redo().run()}
          title="Làm lại"
        />

        <Separator orientation="vertical" className="h-6 mx-1" />

        {/* Font Family */}
        <Select
          value={editor.getAttributes("textStyle").fontFamily || "default"}
          onValueChange={(value) => {
            if (value === "default") {
              editor.chain().focus().unsetFontFamily().run();
            } else {
              editor.chain().focus().setFontFamily(value).run();
            }
          }}
        >
          <SelectTrigger className="h-8 w-[140px] text-[12px] bg-white">
            <SelectValue placeholder="Font chữ" />
          </SelectTrigger>
          <SelectContent>
            {FONT_FAMILIES.map((font) => (
              <SelectItem
                key={font.value}
                value={font.value}
                className="text-[12px]"
              >
                {font.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        {/* Font Size */}
        <Select
          value={editor.getAttributes("textStyle").fontSize?.toString() || "12"}
          onValueChange={(value) => (editor.commands as any).setFontSize(value)}
        >
          <SelectTrigger className="h-8 w-[65px] text-[12px] bg-white">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {FONT_SIZES.map((size) => (
              <SelectItem key={size} value={size} className="text-[12px]">
                {size}pt
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Separator orientation="vertical" className="h-6 mx-1" />

        {/* Text Formatting */}
        <ToolbarButton
          icon={Bold}
          onClick={() => editor.chain().focus().toggleBold().run()}
          isActive={editor.isActive("bold")}
          title="Đậm (Ctrl+B)"
        />
        <ToolbarButton
          icon={Italic}
          onClick={() => editor.chain().focus().toggleItalic().run()}
          isActive={editor.isActive("italic")}
          title="Nghiêng (Ctrl+I)"
        />
        <ToolbarButton
          icon={UnderlineIcon}
          onClick={() => editor.chain().focus().toggleUnderline().run()}
          isActive={editor.isActive("underline")}
          title="Gạch chân (Ctrl+U)"
        />

        <ToolbarButton
          icon={Highlighter}
          onClick={() => editor.chain().focus().toggleHighlight().run()}
          isActive={editor.isActive("highlight")}
          title="Highlight"
        />

        <div
          className="flex items-center gap-1 ml-1 cursor-pointer"
          title="Chọn màu chữ"
        >
          <input
            type="color"
            onInput={(e) =>
              editor
                .chain()
                .focus()
                .setColor((e.target as HTMLInputElement).value)
                .run()
            }
            className="w-6 h-6 p-0 border-none bg-transparent cursor-pointer"
            value={editor.getAttributes("textStyle").color || "#000000"}
          />
        </div>

        <Separator orientation="vertical" className="h-6 mx-1" />

        {/* Headings */}
        <ToolbarButton
          icon={Heading1}
          onClick={() =>
            editor.chain().focus().toggleHeading({ level: 1 }).run()
          }
          isActive={editor.isActive("heading", { level: 1 })}
          title="Tiêu đề 1"
        />
        <ToolbarButton
          icon={Heading2}
          onClick={() =>
            editor.chain().focus().toggleHeading({ level: 2 }).run()
          }
          isActive={editor.isActive("heading", { level: 2 })}
          title="Tiêu đề 2"
        />
        <ToolbarButton
          icon={Heading3}
          onClick={() =>
            editor.chain().focus().toggleHeading({ level: 3 }).run()
          }
          isActive={editor.isActive("heading", { level: 3 })}
          title="Tiêu đề 3"
        />

        <Separator orientation="vertical" className="h-6 mx-1" />

        {/* Lists */}
        <ToolbarButton
          icon={List}
          onClick={() => editor.chain().focus().toggleBulletList().run()}
          isActive={editor.isActive("bulletList")}
          title="Danh sách"
        />
        <ToolbarButton
          icon={ListOrdered}
          onClick={() => editor.chain().focus().toggleOrderedList().run()}
          isActive={editor.isActive("orderedList")}
          title="Danh sách đánh số"
        />

        <Separator orientation="vertical" className="h-6 mx-1" />

        {/* Alignment */}
        <ToolbarButton
          icon={AlignLeft}
          onClick={() => {
            if (editor.isActive("image")) {
              editor.commands.updateAttributes("image", { alignment: "float-left" });
            } else {
              editor.chain().focus().setTextAlign("left").run();
            }
          }}
          isActive={editor.isActive("image", { alignment: "float-left" }) || editor.isActive({ textAlign: "left" })}
          title="Căn trái"
        />
        <ToolbarButton
          icon={AlignCenter}
          onClick={() => {
            if (editor.isActive("image")) {
              editor.commands.updateAttributes("image", { alignment: "block-center" });
            } else {
              editor.chain().focus().setTextAlign("center").run();
            }
          }}
          isActive={editor.isActive("image", { alignment: "block-center" }) || editor.isActive({ textAlign: "center" })}
          title="Căn giữa"
        />
        <ToolbarButton
          icon={AlignRight}
          onClick={() => {
            if (editor.isActive("image")) {
              editor.commands.updateAttributes("image", { alignment: "float-right" });
            } else {
              editor.chain().focus().setTextAlign("right").run();
            }
          }}
          isActive={editor.isActive("image", { alignment: "float-right" }) || editor.isActive({ textAlign: "right" })}
          title="Căn phải"
        />

        <Separator orientation="vertical" className="h-6 mx-1" />

        {/* Link & Image */}
        <ToolbarButton
          icon={LinkIcon}
          onClick={() => setShowLinkDialog(true)}
          isActive={editor.isActive("link")}
          title="Chèn link"
        />
        <ToolbarButton
          icon={ImageIcon}
          onClick={() => setShowImageDialog(true)}
          title="Chèn hình ảnh"
        />

        <Separator orientation="vertical" className="h-6 mx-1" />

        {/* HTML View */}
        <ToolbarButton
          icon={FileCode}
          onClick={handleViewHtml}
          title="Xem/Chỉnh sửa HTML"
        />
      </div>

      <div className="flex-1 overflow-y-auto min-h-0 h-full">
        <style>{`
          .wiki-prose .ProseMirror {
            font-family: "Times New Roman", Times, serif;
            font-size: 12pt;
            line-height: 1.6;
            color: #111;
            text-align: justify;
          }
          .wiki-prose .ProseMirror p {
            margin-bottom: 12pt;
          }
          .wiki-prose .ProseMirror h1 { font-size: 16pt; font-weight: bold; margin-top: 14pt; margin-bottom: 10pt; clear: both; }
          .wiki-prose .ProseMirror h2 { font-size: 14pt; font-weight: bold; margin-top: 12pt; margin-bottom: 8pt; clear: both; }
          .wiki-prose .ProseMirror h3 { font-size: 12pt; font-weight: bold; margin-top: 10pt; margin-bottom: 6pt; clear: both; }
          .wiki-prose .ProseMirror img {
            cursor: pointer;
            transition: all 0.2s;
            max-width: 100%;
            height: auto;
            display: inline-block;
          }
          .wiki-prose .ProseMirror img:hover {
            outline: 2px dashed #2563eb;
          }
          .wiki-prose .ProseMirror img.ProseMirror-selectednode {
            outline: 3px solid #2563eb;
            box-shadow: 0 0 0 6px rgba(37, 99, 235, 0.25);
          }
        `}</style>
        <EditorContent
          editor={editor}
          style={{ minHeight: "100%" }}
          className="bg-white wiki-prose h-full"
        />
      </div>

      {/* Link Dialog */}
      <Dialog open={showLinkDialog} onOpenChange={setShowLinkDialog}>
        <DialogContent className="max-w-xl">
          <DialogHeader>
            <DialogTitle>Chèn Link</DialogTitle>
            <DialogDescription>Nhập URL để tạo liên kết</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label htmlFor="link-url">URL</Label>
              <Input
                id="link-url"
                value={linkUrl}
                onChange={(e) => setLinkUrl(e.target.value)}
                placeholder="https://example.com"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowLinkDialog(false)}>
              {t("common.cancel")}
            </Button>
            <Button onClick={handleAddLink}>{t("richTextEditor.insertLink")}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Image Dialog */}
      <Dialog open={showImageDialog} onOpenChange={setShowImageDialog}>
        <DialogContent className="max-w-xl">
          <DialogHeader>
            <DialogTitle>Chèn Hình ảnh</DialogTitle>
            <DialogDescription>
              Nhập URL hình ảnh hoặc upload file
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label htmlFor="image-url">URL Hình ảnh</Label>
              <Input
                id="image-url"
                value={imageUrl}
                onChange={(e) => setImageUrl(e.target.value)}
                placeholder="https://example.com/image.jpg"
                disabled={uploadingImage}
              />
            </div>

            <div className="relative">
              <div className="absolute inset-0 flex items-center">
                <span className="w-full border-t" />
              </div>
              <div className="relative flex justify-center text-xs uppercase">
                <span className="bg-white px-2 text-gray-500">Hoặc</span>
              </div>
            </div>

            <div>
              <Label htmlFor="image-file">Upload file hình ảnh</Label>
              <Input
                id="image-file"
                type="file"
                accept="image/*"
                onChange={handleImageFileSelect}
                disabled={uploadingImage}
                className="cursor-pointer"
              />
              {imageFile && (
                <p className="text-sm text-green-600 mt-2">
                  ✓ Đã chọn: {imageFile.name} (
                  {(imageFile.size / 1024).toFixed(2)} KB)
                </p>
              )}
              <p className="text-xs text-gray-500 mt-1">
                Chấp nhận: JPG, PNG, GIF, WebP. Tối đa 5MB
              </p>
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setShowImageDialog(false);
                setImageFile(null);
                setImageUrl("");
              }}
              disabled={uploadingImage}
            >
              {t("common.cancel")}
            </Button>
            <Button
              onClick={handleUploadAndInsertImage}
              disabled={uploadingImage || (!imageUrl && !imageFile)}
            >
              {uploadingImage ? t("richTextEditor.uploading") : t("richTextEditor.insertImage")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* HTML Source Dialog */}
      <Dialog open={showHtmlDialog} onOpenChange={setShowHtmlDialog}>
        <DialogContent className="max-w-[98vw] w-[98vw] h-[95vh] max-h-[95vh] overflow-hidden flex flex-col p-6">
          <DialogHeader className="flex-shrink-0">
            <DialogTitle className="text-xl font-semibold">
              Chỉnh sửa HTML
            </DialogTitle>
            <DialogDescription>
              Xem và chỉnh sửa mã HTML trực tiếp. Dialog rộng bằng màn hình để
              dễ soạn thảo.
            </DialogDescription>
          </DialogHeader>
          <div className="flex-1 overflow-hidden min-h-0">
            <Textarea
              value={htmlSource}
              onChange={(e) => setHtmlSource(e.target.value)}
              className="font-mono text-sm w-full h-full resize-none border-2 border-gray-300 focus:border-blue-500 rounded-md p-4"
              placeholder="HTML code sẽ hiển thị ở đây..."
            />
          </div>
          <DialogFooter className="flex-shrink-0 mt-4">
            <Button variant="outline" onClick={() => setShowHtmlDialog(false)}>
              {t("common.cancel")}
            </Button>
            <Button onClick={handleUpdateFromHtml}>{t("richTextEditor.update")}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
