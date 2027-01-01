import { Seal } from "@/components/Seal";
import { LoginForm } from "@/components/LoginForm";
import { InstallApp } from "@/components/InstallApp";

export default function Login() {
  return <main className="center"><div className="box"><Seal /><h1>Admin sign in</h1><LoginForm /><InstallApp label="Install admin app" /></div></main>;
}
