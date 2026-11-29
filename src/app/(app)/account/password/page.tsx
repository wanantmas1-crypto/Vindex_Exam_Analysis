import { PasswordForm } from "./PasswordForm";
export const dynamic = "force-dynamic";
export const metadata = { title: "Change Password" };
export default function ChangePasswordPage() {
  return <div className="max-w-xl"><p className="text-sm font-semibold uppercase tracking-wider text-primary">Account</p><h1 className="mt-2 text-3xl font-bold tracking-tight">Change password</h1><PasswordForm /></div>;
}
