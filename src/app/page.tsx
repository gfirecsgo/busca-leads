import Porta from "@/components/Porta";
import RadarNegocios from "@/components/RadarNegocios";
import { comLogin } from "@/lib/dono";

export default function Page() {
  return comLogin() ? <Porta /> : <RadarNegocios />;
}
