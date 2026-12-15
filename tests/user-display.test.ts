import assert from "node:assert/strict";
import { test } from "node:test";
import {
  getUserAvatarUrl,
  getUserDisplayName,
  getUserInitials
} from "../lib/auth/user-display.ts";

test("getUserInitials handles multi-word and single-word display names", () => {
  assert.equal(getUserInitials("Christen Jacquottet", "christen@example.com"), "CJ");
  assert.equal(getUserInitials("Dana Whitfield", "dana@example.com"), "DW");
  assert.equal(getUserInitials("Mary Ann Smith", "mary@example.com"), "MS");
  assert.equal(getUserInitials("  Christen   -   Jacquottet  ", null), "CJ");
  assert.equal(getUserInitials("Christen", "c@example.com"), "CH");
  assert.equal(getUserInitials("X", "x@example.com"), "X");
});

test("getUserInitials falls back to email local part and finally U", () => {
  assert.equal(getUserInitials(null, "christen.jacquottet@example.com"), "CJ");
  assert.equal(getUserInitials(undefined, "arbor-owner@example.com"), "AO");
  assert.equal(getUserInitials("", "hoa_board+admin@example.com"), "HA");
  assert.equal(getUserInitials("   ", "bud@example.com"), "BU");
  assert.equal(getUserInitials("---", "a@example.com"), "A");
  assert.equal(getUserInitials(null, ""), "U");
  assert.equal(getUserInitials(null, null), "U");
  assert.equal(getUserInitials("...", "@example.com"), "U");
});

test("getUserDisplayName supports Google, Apple, Microsoft, and Facebook metadata shapes", () => {
  assert.equal(
    getUserDisplayName({ user_metadata: { full_name: "  Christen Jacquottet  ", name: "Ignored" } }),
    "Christen Jacquottet"
  );
  assert.equal(
    getUserDisplayName({ user_metadata: { full_name: "   ", name: "Dana Whitfield" } }),
    "Dana Whitfield"
  );
  assert.equal(
    getUserDisplayName({ user_metadata: { given_name: "Mary", family_name: "Smith" } }),
    "Mary Smith"
  );
  assert.equal(
    getUserDisplayName({ user_metadata: { given_name: "  Alex  " } }),
    "Alex"
  );
  assert.equal(
    getUserDisplayName({ user_metadata: { family_name: "Rivera" } }),
    "Rivera"
  );
  assert.equal(getUserDisplayName({ user_metadata: {} }), null);
  assert.equal(getUserDisplayName({ user_metadata: null }), null);
  assert.equal(getUserDisplayName(null), null);
});

test("getUserAvatarUrl allows http(s) URLs and rejects unsafe schemes", () => {
  assert.equal(
    getUserAvatarUrl({ user_metadata: { avatar_url: "https://lh3.googleusercontent.com/a/photo" } }),
    "https://lh3.googleusercontent.com/a/photo"
  );
  assert.equal(
    getUserAvatarUrl({ user_metadata: { picture: "https://graph.facebook.com/123/picture" } }),
    "https://graph.facebook.com/123/picture"
  );
  assert.equal(
    getUserAvatarUrl({ user_metadata: { avatar_url: "http://localhost:54321/avatar.png" } }),
    "http://localhost:54321/avatar.png"
  );
  assert.equal(
    getUserAvatarUrl({ user_metadata: { avatar_url: "javascript:alert(1)" } }),
    null
  );
  assert.equal(
    getUserAvatarUrl({ user_metadata: { picture: "data:image/svg+xml;base64,PHN2Zz4=" } }),
    null
  );
  assert.equal(
    getUserAvatarUrl({
      user_metadata: {
        avatar_url: "javascript:alert(1)",
        picture: "https://cdn.example.com/safe.jpg"
      }
    }),
    "https://cdn.example.com/safe.jpg"
  );
  assert.equal(getUserAvatarUrl({ user_metadata: { avatar_url: "not-a-url" } }), null);
  assert.equal(getUserAvatarUrl({ user_metadata: {} }), null);
});
