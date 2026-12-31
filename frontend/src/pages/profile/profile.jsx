import { useRef, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { ME_KEY, useCurrentUser, setCurrentUser } from '../../hooks/useMe';
import { getApiError } from '../../services/api';
import { updateProfile } from '../../services/profile';
import { useTranslation } from 'react-i18next';
import avatarPlaceholder from '../../assets/pastel_avatar_2.png';
import Avatar from '../../components/ui/Avatar.jsx';
import Button from '../../components/ui/Button.jsx';
import Card from '../../components/ui/Card.jsx';
import FormError from '../../components/ui/FormError.jsx';
import FormField from '../../components/ui/FormField.jsx';
import IconButton from '../../components/ui/IconButton.jsx';
import Modal from '../../components/ui/Modal.jsx';
import Toast from '../../components/ui/Toast.jsx';

export default function Profile() {
    const { t } = useTranslation();
    const { user, isLoading } = useCurrentUser();
    const queryClient = useQueryClient();
    const save = useMutation({
        mutationFn: updateProfile,
        onSuccess(updatedUser) {
            if (queryClient.getQueryData(ME_KEY)?.id === updatedUser.id) {
                setCurrentUser(queryClient, updatedUser);
            }
        },
    });
    const isSaving = save.isPending;

    const [isEditing, setIsEditing] = useState(false);
    const [draftUsername, setDraftUsername] = useState('');
    const [draftName, setDraftName] = useState('');
    const [draftEmail, setDraftEmail] = useState('');
    const [usernameError, setUsernameError] = useState('');
    const [nameError, setNameError] = useState('');
    const [successMessage, setSuccessMessage] = useState('');

    // Avatar changes are previewed locally.
    const [avatarSrc, setAvatarSrc] = useState(avatarPlaceholder);
    const [draftAvatar, setDraftAvatar] = useState(null);
    const [isAvatarEditing, setIsAvatarEditing] = useState(false);
    const [avatarError, setAvatarError] = useState('');
    const avatarInputRef = useRef(null);

    function openEditForm() {
        setDraftUsername(user.username ?? '');
        setDraftName(user.name ?? '');
        setDraftEmail(user.email ?? '');
        setUsernameError('');
        setNameError('');
        save.reset();
        setSuccessMessage('');
        setIsEditing(true);
    }

    function cancelEdit() {
        setDraftUsername(user.username ?? '');
        setDraftName(user.name ?? '');
        setDraftEmail(user.email ?? '');
        setUsernameError('');
        setNameError('');
        save.reset();
        setIsEditing(false);
    }

    function handleSave(event) {
        event.preventDefault();
        if (isSaving) return;

        const username = draftUsername.trim();
        const name = draftName.trim();
        const email = draftEmail.trim();
        const nextUsernameError = /^[a-zA-Z0-9_]{3,20}$/.test(username)
            ? ''
            : 'profile.validation.usernameFormat';
        const nextNameError = name === '' ? 'profile.validation.nameRequired' : '';

        setUsernameError(nextUsernameError);
        setNameError(nextNameError);
        save.reset();

        if (nextUsernameError || nextNameError) return;

        save.mutate({ username, name, email }, {
            onSuccess() {
                setIsEditing(false);
                setSuccessMessage('profile.updated');
            },
        });
    }

    function handleAvatarSelection(event) {
        const file = event.target.files?.[0];
        if (!file) return;

        setAvatarError('');
        if (!['image/png', 'image/jpeg'].includes(file.type)) {
            setAvatarError('profile.validation.avatarType');
            return;
        }
        if (file.size > 1024 * 1024) {
            setAvatarError('profile.validation.avatarSize');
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

    if (!user) {
        return <p role="alert" className="p-6">{t('profile.loginRequired')}</p>;
    }

    const saveError = save.isError && profileErrorMessage(save.error, t);

    return (
        <main className="mx-auto w-full min-w-0 max-w-5xl p-6">
            <Card>
                <div className="flex flex-col gap-6 md:flex-row">
                    <section className="flex flex-col items-center gap-3 rounded-xl bg-surface-tinted p-6 md:w-1/3">
                        <div className="relative">
                            <Avatar src={avatarSrc} alt={t('profile.avatarAlt')} size="lg" />
                            <IconButton
                                icon="camera"
                                size={24}
                                variant="round"
                                label={t('profile.changeAvatar')}
                                className="absolute bottom-1 right-1 p-3"
                                onClick={() => setIsAvatarEditing(true)}
                            />
                        </div>

                        <h1 className="max-w-full text-center text-4xl font-bold">{user.username}</h1>
                        <Button variant="primary" type="button" onClick={openEditForm}>
                            {t('profile.edit')}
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
                                {avatarError && <FormError variant="field">{t(avatarError)}</FormError>}
                                {draftAvatar && (
                                    <div className="flex flex-wrap gap-2">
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
                        <dl className="grid grid-cols-1 gap-x-4 gap-y-1 text-lg sm:grid-cols-[8rem_minmax(0,1fr)] sm:gap-y-4">
                            <dt className="text-muted">{t('common.username')}</dt>
                            <dd className="font-semibold">{user.username}</dd>
                            <dt className="text-muted">{t('common.name')}</dt>
                            <dd className="font-semibold">{user.name}</dd>
                            <dt className="text-muted">{t('common.email')}</dt>
                            <dd className="font-semibold">{user.email}</dd>
                        </dl>
                        <Toast type="success" onDismiss={() => setSuccessMessage('')}>
                            {successMessage ? t(successMessage) : ''}
                        </Toast>
                    </section>
                </div>
            </Card>

            <Modal title={t('profile.edit')} isOpen={isEditing} onClose={cancelEdit}>
                <form onSubmit={handleSave} className="grid grid-cols-1 gap-x-4 gap-y-4 text-lg sm:grid-cols-[8rem_minmax(0,1fr)]">
                    <FormField
                        className="sm:col-span-2 sm:grid-cols-subgrid sm:gap-x-4"
                        variant="standard"
                        id="username"
                        label={t('common.username')}
                        autoComplete="username"
                        type="text"
                        value={draftUsername}
                        onChange={(event) => setDraftUsername(event.target.value)}
                        error={usernameError && t(usernameError)}
                    />

                    <FormField
                        className="sm:col-span-2 sm:grid-cols-subgrid sm:gap-x-4"
                        variant="standard"
                        id="name"
                        label={t('common.name')}
                        autoComplete="name"
                        type="text"
                        value={draftName}
                        onChange={(event) => setDraftName(event.target.value)}
                        error={nameError && t(nameError)}
                    />

                    <FormField
                        className="sm:col-span-2 sm:grid-cols-subgrid sm:gap-x-4"
                        variant="standard"
                        id="email"
                        label={t('common.email')}
                        autoComplete="email"
                        type="email"
                        required
                        value={draftEmail}
                        onChange={(event) => setDraftEmail(event.target.value)}
                    />

                    {saveError && <FormError className="sm:col-span-2">{saveError}</FormError>}
                    <div className="mt-4 flex flex-wrap justify-end gap-3 text-sm sm:col-span-2">
                        <Button variant="primary" type="submit" busy={isSaving} disabled={!hasProfileChanged}>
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


function profileErrorMessage(error, t) {
    const { fields, message } = getApiError(error);
    return Object.values(fields).flat().join('. ') || t(message, { defaultValue: message });
}
