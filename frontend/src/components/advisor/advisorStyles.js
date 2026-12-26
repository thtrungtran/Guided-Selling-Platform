// CSS riêng cho widget (hiệu ứng xuất hiện). Đặt trong code của C để không phải sửa tailwind.config.js của B.
export const ADVISOR_CSS = `
@keyframes adv-in{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}
.adv-in{animation:adv-in .22s ease-out both}
.adv-scroll{scrollbar-width:thin}
.adv-hide-scroll{scrollbar-width:none}.adv-hide-scroll::-webkit-scrollbar{display:none}
@media (prefers-reduced-motion:reduce){.adv-in{animation:none}.animate-ping,.animate-bounce{animation:none!important}}
`;
