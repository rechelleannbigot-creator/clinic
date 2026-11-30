import { useState, useEffect } from "react";
import "../styles/Login.css";
import { login } from "../services/authService";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { auth } from "../services/firebase";
import { getUserData } from "../services/userService";
import logo from "../assets/lcc-logo.jpg";
import { Eye, EyeOff } from "lucide-react";

const normalizeRole = (value) => String(value || "").toLowerCase().replace(/[\s_-]/g, "");
const isRole = (userData, target) => {
    const role = normalizeRole(userData?.role);
    return target === "staff" ? role === "staff" || role === "clinicstaff"
        : target === "admin" ? role === "admin" || role === "administrator"
        : role === target;
};

function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
    const navigate = useNavigate();
    const { user } = useAuth();

  const handleLogin = async (e) => {
    e.preventDefault();

        if (!email || !password) {
      alert("Please enter your email and password.");
      return;
    }

    try {
            const userCredential = await login(email, password); // Authenticate the user
            const userData = await getUserData(userCredential.user.uid);    // Get the user's Firestore document
            console.log(userData); // Display the data in the console

            alert("Login Successful!");

      if (!userData) {
                alert("User profile not found.");
        return;
      }
            if (isRole(userData,"admin")) {
                navigate("/admin");
            } else if (isRole(userData,"staff")) {
                navigate("/staff");
            } else if (isRole(userData,"student")) {
                navigate("/student");
            } else {
                alert("Invalid user role.");
            }


        } catch (error) {
            alert(error.message);
      }

    };

    useEffect(() => {
        const redirectUser = async () => {
            if (!user) return;

            try {
                const userData = await getUserData(user.uid);

                if (!userData) return;

                if (isRole(userData,"admin")) {
                    navigate("/admin", { replace: true });
                } else if (isRole(userData,"staff")) {
                    navigate("/staff", { replace: true });

                } else if (isRole(userData,"student")) {
                    navigate("/student", { replace: true });
                }
    } catch (error) {
                console.error("Error checking user role:", error);
            }
        };

        redirectUser();
    }, [user, navigate]);



     return (
      <div className="login-container">
        <div className="login-overlay"></div>

        <div className="login-card">
          <div className="logo-section">
            <img src={logo} alt="LCC Logo" className="school-logo" />

            <div className="divider"></div>

            <h3>Clinic Management</h3>

            <span> System</span>
          </div>

          <form onSubmit={handleLogin}>
            <div className="input-group">
              <label>Email</label>

              <input
                type="email"
                placeholder=" Email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>

            <div className="input-group">
              <label>Password</label>

              <div className="login-password-input">
                <input
                  type={showPassword ? "text" : "password"}
                  placeholder="Enter Password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
                <button
                  className="login-password-toggle"
                  type="button"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  aria-pressed={showPassword}
                  onClick={() => setShowPassword((visible) => !visible)}
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            <div className="login-options">
              <label className="remember">
                <input type="checkbox" />
                Remember me
              </label>

              <a href="/">Forgot Password?</a>
            </div>

            <button className="login-btn" type="submit">
              Login
          </button>
        </form>

          <div className="footer">
            <p>UNITY • CHARITY • TRUTH</p>
          </div>
      </div>
    </div>
  );
}

export default Login;