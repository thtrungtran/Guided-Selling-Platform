// Avatar nhân vật Mai (SVG tự vẽ, không cần ảnh ngoài). 4 trạng thái: idle | thinking | happy | sorry.
export default function AdvisorAvatar({ state = "idle", size = 40, className = "" }) {
  const eyes = {
    idle: <><circle cx="26" cy="35" r="2.2" fill="#143C35" /><circle cx="38" cy="35" r="2.2" fill="#143C35" /></>,
    thinking: <><circle cx="27" cy="33" r="2.2" fill="#143C35" /><circle cx="39" cy="33" r="2.2" fill="#143C35" /></>,
    happy: <><path d="M23 36q3-4 6 0M35 36q3-4 6 0" stroke="#143C35" strokeWidth="2" fill="none" strokeLinecap="round" /></>,
    sorry: <><circle cx="26" cy="36" r="2.2" fill="#143C35" /><circle cx="38" cy="36" r="2.2" fill="#143C35" /><path d="M22 31l7-2M42 31l-7-2" stroke="#143C35" strokeWidth="1.6" strokeLinecap="round" /></>,
  };
  const mouth = {
    idle: <path d="M28 44q4 3 8 0" stroke="#B4533C" strokeWidth="2" fill="none" strokeLinecap="round" />,
    thinking: <circle cx="32" cy="45" r="2" fill="#B4533C" />,
    happy: <path d="M26 43q6 8 12 0z" fill="#B4533C" />,
    sorry: <path d="M28 46q4-3 8 0" stroke="#B4533C" strokeWidth="2" fill="none" strokeLinecap="round" />,
  };
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" className={className} role="img" aria-label="Mai - trợ lý tư vấn">
      <circle cx="32" cy="32" r="32" fill="#D3E9E1" />
      <path d="M12 34a20 20 0 0140 0v10H12z" fill="#143C35" />
      <circle cx="32" cy="38" r="15" fill="#FFE4D6" />
      <path d="M17 33c4-11 26-11 30 0-8-4-22-4-30 0z" fill="#143C35" />
      {eyes[state] || eyes.idle}
      {mouth[state] || mouth.idle}
      <circle cx="22" cy="42" r="3" fill="#F5B7A6" opacity=".6" />
      <circle cx="42" cy="42" r="3" fill="#F5B7A6" opacity=".6" />
      <path d="M10 36v8M54 36v8M10 44q4 7 14 7" stroke="#1B5749" strokeWidth="3" fill="none" strokeLinecap="round" />
      <circle cx="24" cy="51" r="2.4" fill="#1B5749" />
    </svg>
  );
}
