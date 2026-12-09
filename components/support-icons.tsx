type Icon = "home" | "chat" | "book" | "phone" | "close" | "search" | "arrow" | "check" | "clock" | "edit" | "back";
const paths: Record<Icon,string> = {
  home:"m3 11 9-8 9 8M5 10v10h14V10m-9 10v-6h4v6",
  chat:"M21 11a8 8 0 0 1-8 8H4l2-4a8 8 0 1 1 15-4ZM9 11h7m-7 4h4",
  book:"M12 5v16m0-16C9 3 6 3 3 4v15c3-1 6-1 9 1 3-2 6-2 9-1V4c-3-1-6-1-9 1Z",
  phone:"M8 3H5a2 2 0 0 0-2 2c0 9 7 16 16 16a2 2 0 0 0 2-2v-3l-5-2-2 2a13 13 0 0 1-6-6l2-2-2-5Z",
  close:"m6 6 12 12M18 6 6 18",
  search:"M16 16l5 5m-3-10a7 7 0 1 1-14 0 7 7 0 0 1 14 0Z",
  arrow:"m9 6 6 6-6 6",
  back:"m15 6-6 6 6 6",
  check:"m5 12 4 4 10-10",
  clock:"M12 7v5l3 2m6-2a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z",
  edit:"M13 6H5v14h14v-8m-8 3 2-5 6-6 2 2-6 6-4 3Z",
};
export function SupportIcon({name,size=20}:{name:Icon;size?:number}) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={paths[name]}/></svg>;
}

export function EmptyConversation() {
  return <svg className="support-illustration" width="130" height="105" viewBox="0 0 130 105" role="img" aria-label="A person with a chat bubble" fill="none" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="60" cy="57" r="41" fill="#F0F3FD" stroke="none"/>
    <path d="M45 84v-7c0-9 7-15 16-15s16 6 16 15v7H45Z" stroke="#1B2A6B"/>
    <circle cx="61" cy="48" r="10" stroke="#1B2A6B"/>
    <path d="M80 25c0-8 6-14 14-14h10c8 0 14 6 14 14s-6 14-14 14H91l-8 5 2-9c-3-2-5-6-5-10Z" fill="white" stroke="#1B2A6B"/>
    <path d="M91 25h1m7 0h1m7 0h1M24 69h8m-4-4v8" stroke="#F28C28"/>
  </svg>;
}
