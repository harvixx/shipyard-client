import { useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useDispatch } from "react-redux";
import { setAuthData, fetchUser, clearAuth } from "../store/slices/authSlice";

export default function AuthCallback() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const dispatch = useDispatch();

  useEffect(() => {
    const token = searchParams.get("token");
    
    if (token) {
      dispatch(setAuthData(token));
      dispatch(fetchUser())
        .unwrap()
        .then((fetchedUser) => {
          if (fetchedUser && fetchedUser.role === "moderator") {
            dispatch(clearAuth());
            sessionStorage.setItem("suspension_error", "Access Denied: Support/Staff must use the Admin Portal.");
            navigate("/login", { replace: true });
          } else {
            navigate("/dashboard", { replace: true });
          }
        })
        .catch((errorMsg) => {
          sessionStorage.setItem("suspension_error", errorMsg || "Authentication failed: Unable to retrieve profile.");
          navigate("/login", { replace: true });
        });
    } else {
      navigate("/login", { replace: true });
    }
  }, [searchParams, navigate, dispatch]);

  return (
    <div className="flex h-screen w-screen items-center justify-center bg-zinc-950">
      <div className="flex flex-col items-center gap-4 text-zinc-400">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-zinc-700 border-t-zinc-300" />
        <p className="text-sm font-medium">Authenticating...</p>
      </div>
    </div>
  );
}
