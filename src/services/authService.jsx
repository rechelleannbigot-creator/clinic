import { EmailAuthProvider, reauthenticateWithCredential, signInWithEmailAndPassword, signOut, updatePassword } from "firebase/auth";
import { auth } from "./firebase";

export const login = async (email, password) => {
    return await signInWithEmailAndPassword(auth, email, password);
};

export const logout = async () => {
    return await signOut(auth);
};

export async function changePassword(currentPassword, newPassword, expectedUid) {
    const user = auth.currentUser;
    if (!user || user.uid !== expectedUid) {
        throw Object.assign(new Error("Your session has expired. Please sign in again."), { code: "auth/session-expired" });
    }
    if (!user.email || !user.providerData.some((provider) => provider.providerId === "password")) {
        throw new Error("Password changes are available only for email/password accounts.");
    }
    await reauthenticateWithCredential(user, EmailAuthProvider.credential(user.email, currentPassword));
    if (auth.currentUser?.uid !== expectedUid) {
        throw Object.assign(new Error("Your session has expired. Please sign in again."), { code: "auth/session-expired" });
    }
    await updatePassword(user, newPassword);
}
