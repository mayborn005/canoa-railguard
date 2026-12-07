import { readFile } from "node:fs/promises";
import { watch } from "node:fs";
import { resolve } from "node:path";

export class ArtifactResolver {
  current;
  fingerprint;

  constructor(filePath = process.env.CAATINGA_ARTIFACTS ?? "./caatinga.artifacts.json", network = process.env.CAATINGA_NETWORK ?? "testnet") {
    this.filePath = filePath;
    this.network = network;
  }

  async load() {
    const absolutePath = resolve(this.filePath);
    const raw = await readFile(absolutePath, "utf8");
    if (raw !== this.fingerprint) {
      const parsed = JSON.parse(raw);
      this.validate(parsed);
      this.current = parsed;
      this.fingerprint = raw;
    }
    return { ...(this.current.networks[this.network].contracts.canoaSettlement ?? { contractId: "NOT_DEPLOYED", status: "not_deployed" }) };
  }

  async snapshot() {
    return { network: this.network, contract: "canoaSettlement", ...(await this.load()) };
  }

  async history() {
    const active = await this.snapshot();
    return { network: this.network, contract: "canoaSettlement", active, history: active.history ?? [] };
  }

  watchChanges(onChange) {
    const absolutePath = resolve(this.filePath);
    let timer;
    const watcher = watch(absolutePath, () => {
      clearTimeout(timer);
      timer = setTimeout(async () => {
        try {
          const deployment = await this.load();
          await onChange(deployment);
        } catch (error) {
          console.error("Caatinga artifact reload failed:", error instanceof Error ? error.message : error);
        }
      }, 50);
    });
    return () => {
      clearTimeout(timer);
      watcher.close();
    };
  }

  validate(artifacts) {
    const network = artifacts.networks?.[this.network];
    if (!artifacts.project || typeof artifacts.version !== "number" || !network?.contracts) {
      throw new Error(`Invalid Caatinga artifacts for network ${this.network}`);
    }
  }
}
