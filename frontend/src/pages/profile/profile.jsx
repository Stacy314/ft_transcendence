import { useEffect, useRef, useState } from 'react';
import { apiRequest } from '../../api/client.js';
import { useTranslation } from 'react-i18next';
import avatarPlaceholder from '../../assets/pastel_avatar_2.png';
import Avatar from '../../components/ui/Avatar.jsx';
import Button from '../../components/ui/Button.jsx';
import Card from '../../components/ui/Card.jsx';
import CameraIcon from '../../components/icons/CameraIcon.jsx';
import Input from '../../components/ui/Input.jsx';
import Modal from '../../components/ui/Modal.jsx';
import Toast from '../../components/ui/Toast.jsx';

export default function Profile() {
    const { t } = useTranslation();
    const [user, setUser] = useState(null);
    const [isLoading, setIsLoading] = useState(true);
    const [loadErrorKey, setLoadErrorKey] = useState('');
    const [loadError, setLoadError] = useState('');

    const [isEditing, setIsEditing] = useState(false);
    const [draftUsername, setDraftUsername] = useState('');
    const [draftName, setDraftName] = useState('');
    const [draftEmail, setDraftEmail] = useState('');
    const [isSaving, setIsSaving] = useState(false);
    const [saveError, setSaveError] = useState('');
    const [usernameError, setUsernameError] = useState('');
    const [nameError, setNameError] = useState('');
    const [successMessage, setSuccessMessage] = useState('');

    // The backend does not currently store avatar images, so this is a local preview only.
    const [avatarSrc, setAvatarSrc] = useState(avatarPlaceholder);
    const [draftAvatar, setDraftAvatar] = useState(null);
    const [isAvatarEditing, setIsAvatarEditing] = useState(false);
    const [avatarError, setAvatarError] = useState('');
    const avatarInputRef = useRef(null);

    useEffect(() => {
        let isCurrent = true;

        async function loadProfile() {
            try {
                const response = await apiRequest('/auth/me');

                if (!isCurrent) return;

                if (!response.user) {
                    setLoadError('profile.loginRequired');
                    return;
                }

                setUser(response.user);
                setDraftUsername(response.user.username ?? '');
                setDraftName(response.user.name ?? '');
                setDraftEmail(response.user.email ?? '');
            } catch (error) {
                if (isCurrent) setLoadError(error.message);
            } finally {
                if (isCurrent) setIsLoading(false);
            }
        }

        loadProfile();
        return () => {
            isCurrent = false;
        };
    }, []);

    function openEditForm() {
        setDraftUsername(user.username ?? '');
        setDraftName(user.name ?? '');
        setDraftEmail(user.email ?? '');
        setUsernameError('');
        setNameError('');
        setSaveError('');
        setSuccessMessage('');
        setIsEditing(true);
    }

    function cancelEdit() {
        setDraftUsername(user.username ?? '');
        setDraftName(user.name ?? '');
        setDraftEmail(user.email ?? '');
        setUsernameError('');
        setNameError('');
        setSaveError('');
        setIsEditing(false);
    }

    async function handleSave(event) {
        event.preventDefault();

        const username = draftUsername.trim();
        const name = draftName.trim();
        const email = draftEmail.trim();
        const nextUsernameError = /^[a-zA-Z0-9_]{3,20}$/.test(username)
            ? ''
            : 'Use 3–20 characters: letters, numbers, or underscores.';
        const nextNameError = name === '' ? 'Please enter your name.' : '';

        setUsernameError(nextUsernameError);
        setNameError(nextNameError);
        setSaveError('');

        if (nextUsernameError || nextNameError) return;

        setIsSaving(true);
        try {
            const response = await apiRequest('/profile', {
                method: 'PATCH',
                body: { user: { username, name, email } },
            });

            setUser(response.user);
            setDraftUsername(response.user.username ?? '');
            setDraftName(response.user.name ?? '');
            setDraftEmail(response.user.email ?? '');
            setIsEditing(false);
            setSuccessMessage('profile.updated');
        } catch (error) {
            setSaveError(error.message);
        } finally {
            setIsSaving(false);
        }
    }

    function handleAvatarSelection(event) {
        const file = event.target.files?.[0];
        if (!file) return;

        setAvatarError('');
        if (!['image/png', 'image/jpeg'].includes(file.type)) {
            setAvatarError('Please choose a PNG or JPEG image.');
            return;
        }
        if (file.size > 1024 * 1024) {
            setAvatarError('Please choose an image smaller than 1MB.');
            return;
        }

        const reader = new FileReader();
        reader.onload = () => setDraftAvatar(reader.result);
        reader.readAsDataURL(file);
    }

    function saveAvatarPreview() {
        if (!draftAvatar) return;
        setAvatarSrc(draftAvatar);
        setDraftAvatar(null);
        setAvatarError('');
        setIsAvatarEditing(false);
        if (avatarInputRef.current) avatarInputRef.current.value = '';
    }

    function cancelAvatarPreview() {
        setDraftAvatar(null);
        setAvatarError('');
        setIsAvatarEditing(false);
        if (avatarInputRef.current) avatarInputRef.current.value = '';
    }

    const hasProfileChanged = user && (
        draftUsername.trim() !== user.username ||
        draftName.trim() !== user.name ||
        draftEmail.trim() !== user.email
    );

    if (isLoading) {
        return <p role="status" className="p-6">{t('profile.loadingProfile')}</p>;
    }

    if (loadErrorKey || loadError || !user) {
        const message = loadErrorKey
            ? t(loadErrorKey)
            : loadError || t('profile.loadFailed');

        return <p role="alert" className="p-6">{message}</p>;
    }

    return (
        <main className="mx-auto w-full max-w-5xl p-6">
            <Card>
                <div className="flex flex-col gap-6 md:flex-row">
                    <section className="flex flex-col items-center gap-3 rounded-xl bg-surface-tinted p-6 md:w-1/3">
                        <div className="relative">
                            <Avatar src={avatarSrc} alt={t('profile.avatarAlt')} size="lg" />
                            <button
                                type="button"
                                aria-label={t('profile.changeAvatar')}
                                title={t('profile.changeAvatar')}
                                className="absolute bottom-1 right-1 rounded-full border-2 border-white bg-primary p-3 text-on-primary shadow-md transition-colors hover:bg-primary-hover focus-visible:outline-2 focus-visible:outline-focus"
                                onClick={() => setIsAvatarEditing(true)}
                            >
                                <CameraIcon />
                            </button>
                        </div>

                        <h1 className="text-4xl font-bold">{user.username}</h1>
                        <Button variant="primary" type="button" onClick={openEditForm}>
                            {t('profile.editProfile')}
                        </Button>

                        <Modal
                            title={t('profile.changeAvatar')}
                            isOpen={isAvatarEditing}
                            onClose={cancelAvatarPreview}
                        >
                            <div className="flex flex-col items-center gap-4">
                                <Avatar src={draftAvatar ?? avatarSrc} alt={t('profile.avatarPreviewAlt')} size="lg" />
                                <input
                                    ref={avatarInputRef}
                                    type="file"
                                    accept="image/png, image/jpeg"
                                    onChange={handleAvatarSelection}
                                    hidden
                                />
                                <Button type="button" onClick={() => avatarInputRef.current?.click()}>
                                    {t('profile.chooseImage')}
                                </Button>
                                {avatarError && <p role="alert" className="text-sm text-error">{avatarError}</p>}
                                {draftAvatar && (
                                    <div className="flex gap-2">
                                        <Button type="button" onClick={saveAvatarPreview}>{t('common.save')}</Button>
                                        <Button variant="secondary" type="button" onClick={cancelAvatarPreview}>{t('common.cancel')}</Button>
                                    </div>
                                )}
                            </div>
                        </Modal>
                    </section>

                    <section className="min-w-0 flex-1 p-4">
                        <h2 className="mb-6 border-b-2 border-b-gray-400 pb-3 text-2xl font-bold">
                            {t('profile.accountDetails')}
                        </h2>
                        <dl className="grid grid-cols-[7rem_minmax(0,1fr)] gap-x-4 gap-y-4 text-lg">
                            <dt className="text-muted">{t('common.username')}</dt>
                            <dd className="font-semibold">{user.username}</dd>
                            <dt className="text-muted">{t('common.name')}</dt>
                            <dd className="font-semibold">{user.name}</dd>
                            <dt className="text-muted">{t('common.email')}</dt>
                            <dd className="wrap-break-word font-semibold">{user.email}</dd>
                        </dl>
                        <Toast onDismiss={() => setSuccessMessage('')}>
                            {successMessage ? t(successMessage) : ''}
                        </Toast>
                    </section>
                </div>
            </Card>

            <Modal title={t('profile.editProfile')} isOpen={isEditing} onClose={cancelEdit}>
                <form onSubmit={handleSave} className="grid grid-cols-[7rem_minmax(0,1fr)] gap-x-4 gap-y-4 text-lg">
                    <label htmlFor="username" className="mb-2 block font-medium">{t('common.username')}</label>
                    <Input
                        id="username"
                        type="text"
                        value={draftUsername}
                        onChange={(event) => setDraftUsername(event.target.value)}
                        aria-invalid={Boolean(usernameError)}
                        aria-describedby={usernameError ? 'username-error' : undefined}
                    />
                    {usernameError && <p id="username-error" role="alert" className="col-start-2 text-sm text-error">{usernameError}</p>}

                    <label htmlFor="name" className="mb-2 block font-medium">{t('common.name')}</label>
                    <Input
                        id="name"
                        type="text"
                        value={draftName}
                        onChange={(event) => setDraftName(event.target.value)}
                        aria-invalid={Boolean(nameError)}
                        aria-describedby={nameError ? 'name-error' : undefined}
                    />
                    {nameError && <p id="name-error" role="alert" className="col-start-2 text-sm text-error">{nameError}</p>}

                    <label htmlFor="email" className="mb-2 block font-medium">{t('common.email')}</label>
                    <Input
                        id="email"
                        type="email"
                        required
                        value={draftEmail}
                        onChange={(event) => setDraftEmail(event.target.value)}
                    />

                    {saveError && <p role="alert" className="col-span-2 text-sm text-error">{saveError}</p>}
                    <div className="col-span-2 mt-4 flex justify-end gap-3 text-sm">
                        <Button variant="primary" type="submit" disabled={!hasProfileChanged || isSaving}>
                            {isSaving ? t('common.saving') : t('profile.saveChanges')}
                        </Button>
                        <Button variant="secondary" type="button" onClick={cancelEdit} disabled={isSaving}>
                            {t('common.cancel')}
                        </Button>
                    </div>
                </form>
            </Modal>
        </main>
    );
}
