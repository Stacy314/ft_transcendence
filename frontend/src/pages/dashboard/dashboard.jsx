import { Navigate } from 'react-router-dom';
import ChatSidebar from '../../chat/ChatSidebar';
import { useCurrentUser } from '../../hooks/useMe';
import cozyRoom from '../../assets/gotchi-cozy-room.png';
import CatSprite from '../../components/CatSprite.jsx';
import PetActionEffect from '../../components/PetActionEffect.jsx';
import PetLoadError from '../../components/PetLoadError.jsx';
import Button from '../../components/ui/Button.jsx';
import Panel from '../../components/ui/Panel.jsx';
import PanelTitle from '../../components/ui/PanelTitle.jsx';
import { GOTCHIS } from '../../constants/gotchis';
import {
  usePet,
  useFeedPet,
  usePlayWithPet,
  useCleanPet,
} from '../../hooks/usePet';
import { useCooldown } from '../../hooks/useCooldown';
import { getApiError } from '../../services/api';
import { usePetActionAnimation } from '../../hooks/usePetActionAnimation';
import './style.css';
import { useTranslation } from 'react-i18next';

const PAGE_CLASSES =
  'dashboard-page grid w-[min(34rem,92vw)] min-w-0 self-center py-6';
const SCENE_ID = 'dashboard-gotchi-scene';

const GOTCHI_STATS = [
  { key: 'hunger', label: 'dashboard.hunger', color: '#f58b68' },
  { key: 'health', label: 'dashboard.health', color: '#87c96b' },
  { key: 'energy', label: 'dashboard.energy', color: '#7b9fed' },
];

const CARE_ACTIONS = [
  { type: 'feed', label: 'dashboard.feed', message: 'dashboard.foodTime' },
  { type: 'play', label: 'dashboard.play', message: 'dashboard.playingWithBall' },
  { type: 'clean', label: 'dashboard.clean', message: 'dashboard.bubbleBath' },
];

export default function Dashboard() {
  const { t } = useTranslation();
  const { user } = useCurrentUser();
  const {
    data: gotchi,
    isPending,
    isLoadingError,
    error,
    refetch,
    isFetching,
  } = usePet();

  if (isPending) {
    return (
      <main>
        <p role="status">{t('dashboard.loadingYourGotchi')}</p>
      </main>
    );
  }

  // Treat an initial read failure separately. A failed background refetch can leave usable pet data in the cache.
  if (isLoadingError) {
    return (
      <main className={PAGE_CLASSES}>
        <PetLoadError error={error} isRetrying={isFetching} onRetry={refetch} />
      </main>
    );
  }

  // A successful response with no pet sends the user through first-time selection.
  if (!gotchi) return <Navigate to="/gotchi-selection" replace />;

  // Reset local animation state if a different Gotchi replaces this one.
  return (
    <div className="dashboard-workspace">
      <DashboardContent key={gotchi.id} gotchi={gotchi} />
      {user && <ChatSidebar key={user.id} account={user} />}
    </div>
  );
}

function DashboardContent({ gotchi }) {
  const { t } = useTranslation();
  const { activeAction, playAction, finishAction } = usePetActionAnimation();
  const feed = useFeedPet();
  const play = usePlayWithPet();
  const clean = useCleanPet();
  const mutations = { feed, play, clean };
  const actions = Object.values(mutations);
  // Each action returns a full pet snapshot, so keep care requests sequential.
  const isPending = actions.some((mutation) => mutation.isPending);
  const rejected = actions.find((mutation) => mutation.isError);

  function performAction(type) {
    if (isPending) return;
    actions
      .filter((mutation) => mutation.isError)
      .forEach((mutation) => mutation.reset());
    // Play the effect only once the server confirms that the action succeeded.
    mutations[type].mutate(undefined, { onSuccess: () => playAction(type) });
  }

  return (
    <main className={PAGE_CLASSES} aria-labelledby="dashboard-gotchi-name">
      <Panel
        variant="arched"
        className="dashboard-card grid w-full min-w-0 gap-4"
      >
        <header className="grid min-w-0 justify-items-center px-5">
          <PanelTitle
            className="dashboard-title px-6"
            id="dashboard-gotchi-name"
          >
            {gotchi.name || t('dashboard.yourGotchi')}
          </PanelTitle>
        </header>
        <GotchiScene
          speciesId={gotchi.species}
          activeAction={activeAction}
          onActionComplete={finishAction}
        />
        <GotchiStats gotchi={gotchi} />
        <GotchiCareActions
          activeActionType={activeAction?.type}
          onPlayAction={performAction}
          isPending={isPending}
          readyAt={gotchi.ready_at}
        />
        {rejected && <p role="alert">{t(getApiError(rejected.error).message)}</p>}
      </Panel>
    </main>
  );
}

function GotchiScene({ speciesId, activeAction, onActionComplete }) {
  const species = GOTCHIS.find((gotchiType) => gotchiType.id === speciesId);
  const { t } = useTranslation();
  return (
    <Panel
      variant="inset"
      className="dashboard-scene relative aspect-16/10 w-full min-w-0 overflow-hidden"
      id={SCENE_ID}
      role="group"
      aria-label={t('dashboard.playArea')}
    >
      <img
        className="pointer-events-none absolute inset-0 size-full object-cover"
        src={cozyRoom}
        alt=""
        aria-hidden="true"
        draggable={false}
      />
      <div className="dashboard-pet absolute bottom-[8%] left-1/2 z-1 grid aspect-square -translate-x-1/2 place-items-center text-[5rem]">
        {species?.image ? (
          <CatSprite
            className="relative size-full object-contain [image-rendering:pixelated]"
            image={species.image}
            label={t(`gotchis.${species.id}`, { defaultValue: species.label })}
            species={species.id}
          />
        ) : (
          <span className="grid size-full place-items-center rounded-lg border-2 border-dashed border-white">
            ?
          </span>
        )}
        {/* Each click gets its own key so repeated actions restart the animation. */}
        {activeAction && (
          <PetActionEffect
            key={activeAction.id}
            action={activeAction.type}
            onComplete={() => onActionComplete(activeAction.id)}
          />
        )}
      </div>
    </Panel>
  );
}

function GotchiStats({ gotchi }) {
  const { t } = useTranslation();
  return (
    <div className="mx-2 grid grid-cols-3 gap-3 rounded-3xl bg-[#fff3da80] p-3">
      {GOTCHI_STATS.map(({ key, label, color }) => (
        <StatBar key={key} label={t(label)} value={gotchi[key]} color={color} />
      ))}
    </div>
  );
}

function StatBar({ label, value, color }) {
  return (
    <div>
      <div className="dashboard-stat-label flex flex-col items-center justify-between">
        <span>{label}</span>
        <strong className="text-[1rem]">{value}%</strong>
      </div>
      <progress
        className="dashboard-stat-progress block h-2 w-full appearance-none overflow-hidden rounded-full border-0"
        aria-label={label}
        max={100}
        value={value}
        style={{ '--stat-color': color }}
      />
    </div>
  );
}

function CareButton({
  type,
  label,
  highlighted,
  isPending,
  readyAt,
  onPlayAction,
}) {
  // The server supplies the cooldown; the button displays it using a local deadline.
  const remaining = useCooldown(readyAt);
  return (
    <Button
      variant="round"
      className="dashboard-care-button"
      aria-controls={SCENE_ID}
      data-highlighted={highlighted || undefined}
      disabled={isPending || remaining > 0}
      onClick={() => onPlayAction(type)}
    >
      {label}
      {remaining > 0 && <span className="block">{remaining}s</span>}
    </Button>
  );
}

function GotchiCareActions({
  activeActionType,
  onPlayAction,
  isPending,
  readyAt,
}) {
  const { t } = useTranslation();
  // Announce which care action is playing through a live region.
  const announcement = CARE_ACTIONS.find(
    (action) => action.type === activeActionType,
  )?.message;

  return (
    <div className="flex justify-center gap-[clamp(1rem,5vw,2rem)] pb-1">
      {CARE_ACTIONS.map(({ type, label }) => (
        <CareButton
          key={type}
          type={type}
          label={t(label)}
          highlighted={activeActionType === type}
          isPending={isPending}
          readyAt={readyAt?.[type]}
          onPlayAction={onPlayAction}
        />
      ))}
      <p className="sr-only" role="status" aria-atomic="true">
        {announcement ? t(announcement) : ''}
      </p>
    </div>
  );
}
