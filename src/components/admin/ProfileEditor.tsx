import type { FunctionComponent } from 'react';
import type { Profile } from '../../data/profile';
import { TextField } from './fields';

interface ProfileEditorProps {
    profile: Profile;
    onChange: (profile: Profile) => void;
}

const ProfileEditor: FunctionComponent<ProfileEditorProps> = ({ profile, onChange }) => (
    <section className="admin-card">
        <h2 className="admin-card__title">Profile</h2>
        <p className="admin-hint">
            Used by the profile card on the contact page and by the home page hero. The role and the “open to work” banner are translated text in{' '}
            <code>src/locales/*/common.json</code>.
        </p>

        <div className="admin-grid admin-grid--2">
            <TextField label="Name" value={profile.name} onChange={(value) => onChange({ ...profile, name: value })} />
            <TextField
                label="Phone"
                value={profile.phone}
                onChange={(value) => onChange({ ...profile, phone: value })}
                type="tel"
                placeholder="+33 7 49 92 19 95"
            />
            <TextField
                label="Email"
                value={profile.email}
                onChange={(value) => onChange({ ...profile, email: value })}
                type="email"
                placeholder="you@example.com"
            />
        </div>
    </section>
);

export default ProfileEditor;
