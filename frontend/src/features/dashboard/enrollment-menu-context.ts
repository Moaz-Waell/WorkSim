import { createContext, useContext } from "react";

/**
 * What the panel of "More actions" can do. The panel is created once for all menus, so it gets
 * this from around it.
 */
export const MenuContext = createContext<{ withdraw: () => void }>({
  withdraw: () => {},
});

export const useEnrollmentMenu = () => useContext(MenuContext);
