export type WidgetMessage = {
  role: "user" | "assistant" | "support";
  content: string;
  time: string;
};
export type WidgetTicket = {
  id: string;
  status: "Answered" | "Waiting";
  replies: {id: string; content: string; time: string}[];
};
export type WidgetContext = {page: string; leadId?: string};
export type WidgetTicketContext = {
  role: string;
  tier: number;
  page: string;
  leadId: string | null;
};
