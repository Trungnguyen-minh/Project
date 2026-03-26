import React, { createContext, useState, ReactNode } from "react";

export type CurrentUser = {
  uid: string;
  username: string;
  password: string;
  role: "admin" | "user";
  createdAt: number;
  lastLoginAt: number;
};

export type UserContextType = {
  currentUser: CurrentUser | null;
  setCurrentUser: (user: CurrentUser | null) => void;
};

export const UserContext = createContext<UserContextType | undefined>(undefined);

export function UserProvider({ children }: { children: ReactNode }) {
  const [currentUser, setCurrentUser] = useState<CurrentUser | null>(null);

  return (
    <UserContext.Provider value={{ currentUser, setCurrentUser }}>
      {children}
    </UserContext.Provider>
  );
}

export function useUser() {
  const context = React.useContext(UserContext);
  if (!context) {
    throw new Error("useUser must be used within UserProvider");
  }
  return context;
}
