import { File, FileArchive, FileImage, FileText, FileVideo } from "lucide-react";

interface FileTypeBadgeProps {
  mimeType: string;
  name: string;
}

export function FileTypeBadge({ mimeType, name }: FileTypeBadgeProps) {
  const lower = name.toLowerCase();
  let Icon = File;

  if (mimeType.startsWith("image/") || /\.(png|jpe?g|gif|webp|svg|heic)$/.test(lower)) {
    Icon = FileImage;
  } else if (mimeType.startsWith("video/") || /\.(mp4|mov|webm|mkv)$/.test(lower)) {
    Icon = FileVideo;
  } else if (mimeType.includes("zip") || /\.(zip|tar|gz|rar|7z)$/.test(lower)) {
    Icon = FileArchive;
  } else if (mimeType.startsWith("text/") || /\.(pdf|md|txt|json|ts|tsx|js|py)$/.test(lower)) {
    Icon = FileText;
  }

  return (
    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px] border border-[#E6E3DC] bg-white text-[#141413]">
      <Icon className="h-4 w-4" strokeWidth={1.6} />
    </span>
  );
}
