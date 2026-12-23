import lobbyMetroBackdropImg from '../assets/images/lobby_metro_backdrop_1796398259719.jpg';

/**
 * Shared architectural cyber-metro backdrop used across all Lobby modals & pages
 * so every screen shares one cohesive, understated studio aesthetic.
 */
export function LobbyPageBackdrop({ blur = true }: { blur?: boolean }) {
  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 z-0 pointer-events-none overflow-hidden bg-[#050914]"
    >
      <img
        src={lobbyMetroBackdropImg}
        alt=""
        className={`w-full h-full object-cover object-center opacity-30 ${blur ? 'blur-[6px] scale-105' : 'scale-100'}`}
      />
      <div className="absolute inset-0 bg-gradient-to-b from-[#040812]/90 via-[#070d1d]/82 to-[#03060f]/95" />
      <div
        className="absolute inset-0 opacity-45"
        style={{
          backgroundImage:
            'radial-gradient(ellipse 70% 45% at 50% 0%, rgba(56,189,248,0.16), transparent 72%), linear-gradient(rgba(148,163,184,0.045) 1px, transparent 1px), linear-gradient(90deg, rgba(148,163,184,0.045) 1px, transparent 1px)',
          backgroundSize: '100% 100%, 48px 48px, 48px 48px',
        }}
      />
    </div>
  );
}
