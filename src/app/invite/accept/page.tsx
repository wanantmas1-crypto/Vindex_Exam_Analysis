import { db } from "@/lib/db";
import { getSession } from "@/lib/auth";
import Link from "next/link";

export const instant = false;

export default async function InviteAcceptPage({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const params = await searchParams;
  const token = params.token?.trim();
  if (!token) {
    return (
      <div className="mx-auto max-w-lg p-8">
        <h1 className="text-xl font-bold">Invalid invite link</h1>
        <p className="mt-2 text-muted">Missing token.</p>
        <Link className="mt-4 inline-block text-primary underline" href="/login">Go to login</Link>
      </div>
    );
  }
  const invite = await db.staffInvite.findUnique({ where: { token }, include: { school: true } });
  if (!invite || invite.acceptedAt) {
    return (
      <div className="mx-auto max-w-lg p-8">
        <h1 className="text-xl font-bold">Invite not found or already used</h1>
        <p className="mt-2 text-muted">This invite link is invalid or has already been accepted.</p>
        <Link className="mt-4 inline-block text-primary underline" href="/login">Go to login</Link>
      </div>
    );
  }
  if (invite.expiresAt && invite.expiresAt < new Date()) {
    return (
      <div className="mx-auto max-w-lg p-8">
        <h1 className="text-xl font-bold">Invite expired</h1>
        <p className="mt-2 text-muted">This invite link has expired. Ask your school admin for a new one.</p>
        <Link className="mt-4 inline-block text-primary underline" href="/login">Go to login</Link>
      </div>
    );
  }
  const session = await getSession();
  if (!session) {
    return (
      <div className="mx-auto max-w-lg p-8">
        <h1 className="text-xl font-bold">Accept invite</h1>
        <p className="mt-2 text-muted">You’ve been invited to join <strong>{invite.school.name}</strong> as {invite.role} ({invite.email}).</p>
        <p className="mt-2 text-sm text-muted">Sign in with the email <strong>{invite.email}</strong> to accept this invite.</p>
        <Link className="mt-4 inline-block rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-white" href={`/login?next=${encodeURIComponent(`/invite/accept?token=${token}`)}`}>Sign in</Link>
      </div>
    );
  }
  // Session exists: if email matches, link them
  if (session.email.toLowerCase() !== invite.email.toLowerCase()) {
    return (
      <div className="mx-auto max-w-lg p-8">
        <h1 className="text-xl font-bold">Wrong account</h1>
        <p className="mt-2 text-muted">This invite is for <strong>{invite.email}</strong>, but you are signed in as <strong>{session.email}</strong>. Sign out and sign in with the invited email.</p>
        <Link className="mt-4 inline-block text-primary underline" href="/login">Go to login</Link>
      </div>
    );
  }
  // Link: create profile if not exists
  const existingProfile = await db.staffProfile.findUnique({ where: { userId: session.id } });
  if (existingProfile) {
    return (
      <div className="mx-auto max-w-lg p-8">
        <h1 className="text-xl font-bold">Already have a profile</h1>
        <p className="mt-2 text-muted">Your account already has a staff profile. Contact your admin if this invite was for a different school.</p>
        <Link className="mt-4 inline-block text-primary underline" href="/dashboard">Go to dashboard</Link>
      </div>
    );
  }
  await db.staffProfile.create({
    data: { userId: session.id, schoolId: invite.schoolId, role: invite.role, isApproved: true },
  });
  await db.staffInvite.update({ where: { id: invite.id }, data: { acceptedAt: new Date(), userId: session.id } });
  return (
    <div className="mx-auto max-w-lg p-8">
      <h1 className="text-xl font-bold">Invite accepted</h1>
      <p className="mt-2 text-muted">You’ve been added to <strong>{invite.school.name}</strong> as {invite.role}.</p>
      <Link className="mt-4 inline-block rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-white" href="/dashboard">Go to dashboard</Link>
    </div>
  );
}