import { LogOut } from "lucide-react";
import { signOut } from "@/actions/auth";
import { leaveLookup } from "@/actions/customer";

export function SignOutButton({ staff }: { staff?: boolean }) {
  return (
    <form action={staff ? signOut : leaveLookup}>
      {staff && <input type="hidden" name="staff" value="1" />}
      <button className="header-button">
        <LogOut size={13} />
        <span>{staff ? "Đăng xuất" : "Thoát"}</span>
      </button>
    </form>
  );
}
