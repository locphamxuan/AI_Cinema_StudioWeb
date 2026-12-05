import { ProfileForm } from '@/components/ProfileForm';
import { SignatureForm } from '@/components/SignatureForm';
import { Badge, CARD, Facts, Guarded, PageTitle } from '@/components/ui';
import { LEGAL_FIELD_LABEL } from '@/lib/domain/legal-profile';
import { loadProfile, loadSignature } from '@/lib/session/portal-data';

export const metadata = { title: 'Hồ sơ pháp lý - Cổng hãng phim' };

async function Profile() {
  const [profile, signature] = await Promise.all([loadProfile(), loadSignature()]);
  return (
    <div className="grid gap-5 lg:grid-cols-[1fr_2fr]">
      <section className={`${CARD} space-y-4 p-5`}>
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-base font-semibold">Do AI Cinema nhập</h2>
          {profile.complete ? <Badge tone="done">Đủ để ký</Badge> : <Badge tone="action">Còn thiếu</Badge>}
        </div>
        <Facts
          items={[
            ['Tên Hãng phim', profile.name],
            ['Email nhận hợp đồng', profile.email ?? '-'],
            ['Người đại diện', profile.contactName ?? 'Chưa có'],
            ['Điện thoại', profile.phone ?? '-'],
          ]}
        />
        <p className="text-xs leading-relaxed text-muted">Muốn sửa, hãy liên hệ AI Cinema.</p>
        {!profile.complete && (
          <p className="text-xs font-medium text-amber-700 dark:text-amber-300">
            Còn thiếu: {profile.missing.map((field) => LEGAL_FIELD_LABEL[field]).join(', ')}.
          </p>
        )}
      </section>
      <section className={`${CARD} space-y-4 p-5`}>
        <h2 className="text-base font-semibold">Hãng phim tự điền</h2>
        <ProfileForm profile={profile} />
      </section>
      <section className={`${CARD} space-y-4 p-5 lg:col-start-2`}>
        <div className="space-y-1">
          <h2 className="text-base font-semibold">Ảnh chữ ký</h2>
          <p className="text-xs text-muted">Khi bấm ký hợp đồng, hệ thống tự ghép ảnh này vào ô Bên B kèm họ tên, chức vụ và ngày ký rồi gửi cho AI Cinema.</p>
        </div>
        <SignatureForm signature={signature} />
      </section>
    </div>
  );
}

export default function ProfilePage() {
  return (
    <>
      <PageTitle title="Hồ sơ pháp lý" description="Thông tin Hãng phim (Bên B) in trên hợp đồng và ảnh chữ ký dùng khi ký. Điền đủ thì mới ký được." />
      <Guarded load={() => Profile()} />
    </>
  );
}
