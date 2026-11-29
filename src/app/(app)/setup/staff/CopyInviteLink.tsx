"use client";
export function CopyInviteLink({ path }: { path: string }) {
  const full = typeof window !== "undefined" ? `${window.location.origin}${path}` : path;
  return (
    <button
      type="button"
      className="text-primary underline text-xs"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(full);
          alert("Copied invite link");
        } catch {
          prompt("Copy this link:", full);
        }
      }}
    >
      Copy link
    </button>
  );
}