import lobbyMetroBackdropImg from '../assets/images/lobby_metro_clean_1798780737221.jpg';

/**
 * Shared architectural metropolitan twilight backdrop used across all Lobby modals & pages
 * so every screen shares one cohesive, understated studio aesthetic.
 */
export function LobbyPageBackdrop({ blur = true }: { blur?: boolean }) {
  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 z-0 pointer-events-none overflow-hidden bg-[#040812]"
    >
      <img
        src={lobbyMetroBackdropImg}
        alt=""
        referrerPolicy="no-referrer"
        className={`w-full h-full object-cover object-center opacity-38 ${blur ? 'blur-[5px] scale-[1.04]' : 'scale-100'}`}
      />
      <div className="absolute inset-0 bg-gradient-to-b from-[#040812]/88 via-[#070d19]/78 to-[#03060f]/94" />
      <div
        className="absolute inset-0 opacity-40"
        style={{
          backgroundImage:
            'radial-gradient(ellipse 68% 42% at 50% 0%, rgba(56,189,248,0.14), transparent 72%), linear-gradient(rgba(148,163,184,0.035) 1px, transparent 1px), linear-gradient(90deg, rgba(148,163,184,0.035) 1px, transparent 1px)',
          backgroundSize: '100% 100%, 56px 56px, 56px 56px',
        }}
      />
    </div>
  );
}
