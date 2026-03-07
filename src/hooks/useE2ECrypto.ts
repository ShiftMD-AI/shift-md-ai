import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import {
  generateKeyPair,
  hasLocalKeyPair,
  encryptMessage,
  decryptMessage,
  isEncrypted,
} from "@/lib/e2eCrypto";

/**
 * Hook that manages E2E encryption key lifecycle:
 * - Auto-generates a key pair on first login if none exists
 * - Publishes the public key to the database
 * - Provides encrypt/decrypt helpers
 */
export function useE2ECrypto() {
  const { user, isDemo } = useAuth();
  const [ready, setReady] = useState(false);
  const [publicKeysCache, setPublicKeysCache] = useState<Record<string, string>>({});

  // Initialize key pair on mount
  useEffect(() => {
    if (!user || isDemo) {
      setReady(true);
      return;
    }

    const init = async () => {
      try {
        const hasKey = await hasLocalKeyPair();

        if (!hasKey) {
          // Generate new key pair
          const { publicKeyPem } = await generateKeyPair();

          // Upsert public key to database
          await supabase.from("user_public_keys" as any).upsert(
            { user_id: user.id, public_key: publicKeyPem, updated_at: new Date().toISOString() },
            { onConflict: "user_id" }
          );
        }

        setReady(true);
      } catch (err) {
        console.error("E2E key init failed:", err);
        setReady(true); // Still set ready so app doesn't hang
      }
    };

    init();
  }, [user, isDemo]);

  // Fetch a recipient's public key (with caching)
  const getRecipientPublicKey = useCallback(
    async (recipientUserId: string): Promise<string | null> => {
      if (publicKeysCache[recipientUserId]) return publicKeysCache[recipientUserId];

      const { data } = await supabase
        .from("user_public_keys" as any)
        .select("public_key")
        .eq("user_id", recipientUserId)
        .maybeSingle();

      const key = (data as any)?.public_key ?? null;
      if (key) {
        setPublicKeysCache((prev) => ({ ...prev, [recipientUserId]: key }));
      }
      return key;
    },
    [publicKeysCache]
  );

  // Encrypt a message for a recipient
  const encrypt = useCallback(
    async (plaintext: string, recipientUserId: string): Promise<string> => {
      if (isDemo) return plaintext; // Skip encryption in demo mode

      const pubKey = await getRecipientPublicKey(recipientUserId);
      if (!pubKey) {
        // Recipient hasn't set up encryption yet — send unencrypted
        return plaintext;
      }
      return encryptMessage(plaintext, pubKey);
    },
    [isDemo, getRecipientPublicKey]
  );

  // Decrypt a message
  const decrypt = useCallback(
    async (ciphertext: string): Promise<string> => {
      if (isDemo || !isEncrypted(ciphertext)) return ciphertext;
      return decryptMessage(ciphertext);
    },
    [isDemo]
  );

  return { ready, encrypt, decrypt, isEncrypted };
}
