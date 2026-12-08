/** Centralized route paths and URL builders for VayNhanh24. */
export const ROUTES = {
  home: "/",
  homeWithLoan: (loanId: string) => `/?ho-so=${loanId}`,

  customerLoans: "/ho-so",
  customerLoan: (id: string) => `/ho-so/${id}`,

  admin: "/quan-tri",
  adminLogin: "/quan-tri/dang-nhap",
  adminMfa: "/quan-tri/xac-thuc",
  adminAccount: "/quan-tri/tai-khoan",
  adminBanks: "/quan-tri/ngan-hang",
  adminNewLoan: "/quan-tri/ho-so/moi",
  adminLoan: (id: string) => `/quan-tri/ho-so/${id}`,
  adminLoanSaved: (id: string) => `/quan-tri/ho-so/${id}?da-luu=1`,
  adminLoanPreview: (id: string) => `/quan-tri/ho-so/${id}?xem-truoc=1`,
  adminEditLoan: (id: string) => `/quan-tri/ho-so/${id}/sua`,

  loanQr: (id: string, version: number) => `/api/ho-so/${id}/qr?v=${version}`,
  loanQrDownload: (id: string, version: number) => `/api/ho-so/${id}/qr?v=${version}&tai=1`,
} as const;
