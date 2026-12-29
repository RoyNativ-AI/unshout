# Account

The rule is A51 in [core.md](core.md), and the markup is in `examples/settings.html` of the repository. Any sign in service works. Draw the screens yourself, and let the service do the work.

## With Clerk

Use the user object from `useUser()` instead of the ready `<UserProfile />`, which has its own look.

| Row | What to call |
| --- | --- |
| Photo | `user.setProfileImage({ file })` |
| Name | `user.update({ firstName, lastName })` |
| Add an email | `user.createEmailAddress({ email })`, then `prepareVerification({ strategy: "email_code" })` and `attemptVerification({ code })` on the result |
| Main email | `user.update({ primaryEmailAddressId })` |
| Remove an email | `destroy()` on the address |
| Password | `user.updatePassword({ currentPassword, newPassword, signOutOfOtherSessions })` |
| Two steps | `user.createTOTP()`, then `user.verifyTOTP({ code })`, then `user.createBackupCode()`. Off: `user.disableTOTP()` |
| Connect a service | `user.createExternalAccount({ strategy: "oauth_google", redirectUrl })`, then open the address it returns |
| Disconnect | `destroy()` on the external account |
| Devices | `user.getSessions()`. Each has `latestActivity`, `lastActiveAt` and `revoke()` |
| Sign out | `signOut()` from `useClerk()` |
| Delete | `user.delete()`, when it is allowed in the Dashboard |

- Clerk asks to confirm it is really the person before some of these. Wrap them in `useReverification()`.
- Show a row only when the setting is on in the project, and hide `Password` for people who have none (`user.passwordEnabled`).
- Never let people remove their last way to sign in.
- Before deleting the user, end the paid plan and delete the data on the server.

Names were read from the types of `@clerk/shared` 4.55. Check them against the version in the project.

## Without Clerk

The same rows, over the functions of the service in the project. When something is not supported, leave its row out. Do not draw a control that does nothing.
