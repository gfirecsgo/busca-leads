import { describe, expect, it } from "vitest";
import { baixar, ipPublico, resolverPublico, urlSegura } from "./baixar";

describe("leitura de sites", () => {
  it("separa endereço público de interno", () => {
    for (const ip of ["8.8.8.8", "172.32.0.1", "2606:4700::1111"]) expect(ipPublico(ip), ip).toBe(true);
    for (const ip of [
      "127.0.0.1", "10.1.2.3", "172.16.0.1", "192.168.0.1", "169.254.169.254", "100.64.0.1", "0.0.0.0", "255.255.255.255",
      "::1", "::", "fc00::1", "fe80::1", "::ffff:127.0.0.1", "::ffff:8.8.8.8", "2002:7f00:1::", "64:ff9b::7f00:1", "nada",
    ])
      expect(ipPublico(ip), ip).toBe(false);
  });
  it("recusa endereço interno escrito de qualquer jeito", () => {
    for (const u of ["http://127.0.0.1", "http://2130706433", "http://0x7f.1", "http://127.1.", "http://[::1]/", "file:///etc/passwd", "https://a.com:8443/", "x"])
      expect(urlSegura(u), u).toBeNull();
    expect(urlSegura("/contato", "https://a.com/x")?.toString()).toBe("https://a.com/contato");
    expect(urlSegura("//192.168.0.1/", "https://a.com/x")).toBeNull();
  });
  it("recusa nome que aponta para este computador", async () => {
    const erro = await new Promise((r) => resolverPublico("localhost", { all: true }, (e) => r(e)));
    expect(String(erro)).toContain("interno");
    await expect(baixar("http://localhost/")).rejects.toThrow("interno");
  });
});
