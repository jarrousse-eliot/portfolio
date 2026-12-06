import type { FunctionComponent } from 'react';
import type { Profile } from '../../data/profile';
import { TextField } from './fields';
import ImagePicker from './ImagePicker';

interface ProfileEditorProps {
    profile: Profile;
    onChange: (profile: Profile) => void;
    /** Commits a picture and answers its path relative to the site root. */
    onUploadImage?: (file: File) => Promise<string>;
    /** Lists the pictures already in the repository, to pick one instead of uploading again. */
    onBrowseMedia?: () => Promise<string[]>;
}

const ProfileEditor: FunctionComponent<ProfileEditorProps> = ({ profile, onChange, onUploadImage, onBrowseMedia }) => (
    <section className="admin-card">
        <h2 className="admin-card__title">Profile</h2>
        <p className="admin-hint">
            Used by the profile card on the contact page and by the home page hero. The role and the “open to work” banner are
            edited in the <strong>Text &amp; labels</strong> tab.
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

        <ImagePicker
            label="Profile picture"
            value={profile.photo ?? ''}
            onChange={(value) => onChange({ ...profile, photo: value })}
            onUpload={onUploadImage}
            onBrowse={onBrowseMedia}
            placeholder="images/profile/me.jpg"
            hint="Shown on the profile card. An upload is committed to public/images/profile/ straight away; empty shows the site logo."
        />

        <TextField
            label="Picture alt text (optional)"
            value={profile.photoAlt ?? ''}
            onChange={(value) => onChange({ ...profile, photoAlt: value })}
            placeholder="Eliot Jarrousse"
            hint="Describes the picture for screen readers and search engines; empty uses your name."
        />
    </section>
);

export default ProfileEditor;
