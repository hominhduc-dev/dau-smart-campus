import { api } from "./api";

export interface ApiDeviceLoan {
  id: number;
  room: string;
  receiveAt: string;
  returnAt: string;
  items: { name: string; qty: number }[];
  requesterName: string;
  status: string;
  createdAt: string;
}

export const campusApi = {
  loans: () => api<ApiDeviceLoan[]>("/campus/loans"),
  createLoan: (body: { room: string; receiveAt: string; returnAt: string; items: { name: string; qty: number }[] }) =>
    api<ApiDeviceLoan>("/campus/loans", { method: "POST", body }),
};
