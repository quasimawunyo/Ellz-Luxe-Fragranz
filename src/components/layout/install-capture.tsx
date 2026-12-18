export function InstallCapture({ nonce }: { nonce?: string }) {
  const source = `(function(){window.__elfInstallHook=true;if("serviceWorker"in navigator){navigator.serviceWorker.register("/sw.js").catch(function(){});}window.addEventListener("beforeinstallprompt",function(event){event.preventDefault();window.__elfInstallPrompt=event;window.dispatchEvent(new Event("elf-install-ready"));});})()`;
  return <script nonce={nonce} suppressHydrationWarning dangerouslySetInnerHTML={{ __html: source }} />;
}
