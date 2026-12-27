import { Capacitor } from "@capacitor/core";
import { Filesystem, Directory } from "@capacitor/filesystem";
import { Share } from "@capacitor/share";
export function isNativeApp() {
  return Capacitor.isNativePlatform();
}
export async function shareNativeFile(data: string, filename: string) {
  const file = await Filesystem.writeFile({
    path: `exports/${Date.now()}-${filename}`,
    data,
    directory: Directory.Cache,
    recursive: true,
  });
  await Share.share({ title: filename, url: file.uri });
}
