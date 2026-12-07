import { useParams } from 'react-router-dom';

import Card from '../../components/ui/Card.jsx';
import Avatar from '../../components/ui/Avatar.jsx';

export default function OtherUserProfile() {
    const { userId } = useParams();

    return (
        <main>
            <h1>Friend profile</h1>
            <p>Viewing user ID: {userId}</p>
        </main>
    );
}