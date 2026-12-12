"use client";

import { isPasskeyKeystore, masterFromMnemonic } from "@qora/sdk";
import { Fingerprint } from "lucide-react";
import { useState } from "react";
import type { Address } from "viem";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/field";
import { Tile } from "@/components/ui/tile";
import type { Profile } from "@/lib/storage";
import { openVaultKey } from "@/lib/vault-key";
import { useSession } from "@/state/session";

/** Opens the vault key on this device (passkey or passphrase) and keeps it in memory for this tab. */
export const UnlockPanel = ({ owner, profile, compact = false }: { owner: Address; profile: Profile; compact?: boolean }) => {
  const unlock = useSession((s) => s.unlock);
  const [passphrase, setPassphrase] = useState("");
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);
  const passkey = isPasskeyKeystore(profile.keystore);

  const open = async () => {
    setBusy(true);
    setError(undefined);
    try {
      const mnemonic = await openVaultKey(profile.keystore, passphrase);
      unlock(owner, masterFromMnemonic(mnemonic));
      setPassphrase("");
    } catch (e) {
      setError(e instanceof Error ? (e.name === "NotAllowedError" ? "The passkey prompt was closed. Try again." : e.message) : "Could not unlock");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Tile title="Unlock your vault key" className={compact ? "" : "mx-auto max-w-[30rem]"}>
      {passkey ? (
        <div className="space-y-4">
          <p className="text-ink-muted text-[0.9375rem] leading-[1.6]">Your vault key is sealed by a passkey on this device. It stays in this tab and is forgotten when you lock or close it.</p>
          <Button onClick={open} disabled={busy} className="w-full">
            <Fingerprint className="size-4" />
            {busy ? "Waiting for passkey…" : "Unlock with passkey"}
          </Button>
          {error && <p className="text-danger text-[0.8125rem]">{error}</p>}
        </div>
      ) : (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void open();
          }}
          className="space-y-4"
        >
          <p className="text-ink-muted text-[0.9375rem] leading-[1.6]">
            Your vault key is encrypted on this device. Enter the passphrase you set. It stays in this tab and is forgotten when you lock or close it.
          </p>
          <Input label="Passphrase" type="password" autoComplete="current-password" value={passphrase} onChange={(e) => setPassphrase(e.target.value)} error={error} autoFocus />
          <Button type="submit" disabled={!passphrase || busy} className="w-full">
            {busy ? "Unlocking…" : "Unlock"}
          </Button>
        </form>
      )}
    </Tile>
  );
};
