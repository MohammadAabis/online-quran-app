import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { KeyRound, LogOut, UserRound } from 'lucide-react';
import { Alert, Button, Card, CardHeader, Input, Select } from '../components/ui';
import { PageHeader } from '../layouts/AppShell';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { api } from '../lib/api';
import { useForm } from '../lib/hooks';
import { allTimezones } from '../lib/time';

export default function Account() {
  const { user, setUser } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const timezones = useMemo(allTimezones, []);

  const profile = useForm({ fullName: user.fullName, phone: user.phone ?? '', timezone: user.timezone });
  const saveProfile = profile.submit(async (v) => {
    const d = await api.patch('/auth/profile', { fullName: v.fullName, phone: v.phone || undefined, timezone: v.timezone });
    setUser(d.user);
    toast.success('Profile updated');
  });

  const pw = useForm({ currentPassword: '', newPassword: '', confirm: '' });
  const savePassword = pw.submit(async (v) => {
    if (v.newPassword !== v.confirm) {
      throw Object.assign(new Error('Passwords do not match'), { fields: { confirm: 'Passwords do not match' } });
    }
    await api.post('/auth/change-password', { currentPassword: v.currentPassword, newPassword: v.newPassword });
    pw.setValues({ currentPassword: '', newPassword: '', confirm: '' });
    toast.success('Password changed. Other devices have been signed out.');
  });

  const logoutAll = async () => {
    await api.post('/auth/logout-all');
    setUser(null);
    navigate('/login', { replace: true });
  };

  return (
    <>
      <PageHeader title="Account settings" />
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader icon={UserRound} title="Profile" subtitle={user.email} />
          <form onSubmit={saveProfile} className="space-y-4 p-5" noValidate>
            {profile.formError && <Alert>{profile.formError}</Alert>}
            <Input label="Full name" {...profile.bind('fullName')} />
            <Input label="Phone / WhatsApp" type="tel" {...profile.bind('phone')} />
            <Select label="Time zone" hint="All class times are displayed in this zone." {...profile.bind('timezone')}>
              {timezones.map((z) => <option key={z} value={z}>{z}</option>)}
            </Select>
            <Button type="submit" loading={profile.submitting}>Save profile</Button>
          </form>
        </Card>

        <Card>
          <CardHeader icon={KeyRound} title="Change password" />
          <form onSubmit={savePassword} className="space-y-4 p-5" noValidate>
            {pw.formError && <Alert>{pw.formError}</Alert>}
            <Input label="Current password" type="password" autoComplete="current-password" {...pw.bind('currentPassword')} />
            <Input label="New password" type="password" autoComplete="new-password" hint="At least 8 characters with letters and numbers." {...pw.bind('newPassword')} />
            <Input label="Confirm new password" type="password" autoComplete="new-password" {...pw.bind('confirm')} />
            <Button type="submit" loading={pw.submitting}>Update password</Button>
          </form>
          <div className="border-t border-slate-100 p-5">
            <Button variant="secondary" onClick={logoutAll}>
              <LogOut className="size-4" /> Sign out of all devices
            </Button>
          </div>
        </Card>
      </div>
    </>
  );
}
