import { useParams } from 'react-router-dom';

import Card from '../../components/ui/Card.jsx';
import Avatar from '../../components/ui/Avatar.jsx';
import Button from '../../components/ui/Button.jsx';
import avatarPlaceholder from '../../assets/pastel_avatar_2.png';
import petPlaceholder from '../../assets/Cat2.png'

export default function OtherUserProfile() {
    const { userId } = useParams();

    return (
        <main className="mx-auto w-full max-w-3xl p-6">
            <Card className="flex flex-col md:flex-row items-center gap-6">
                <Avatar  src={avatarPlaceholder} alt="Profile picture" size="md"></Avatar>
                <h1 className="text-4xl font-bold">username</h1>
                <div className="self-center md:ml-auto md:mr-6">
                    <Button
                    variant="primary"
                    type="button"
                    aria-label="Add friend"
                    title="Add friend"
                    >
                    Add friend
                    </Button>
                </div>
            </Card>
            <Card className="mt-6 flex h-70 items-center justify-center">
                <img 
                src={petPlaceholder} 
                alt="Cat" 
                className="max-h-full max-w-full object-contain"
                />
            </Card>
        </main>
    );
}