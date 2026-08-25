# MarvelVerse Production Fortify

I want you to perform a complete FINAL PRODUCTION REBUILD, REPAIR, SECURITY AUDIT, DATA PERSISTENCE FIX, AND DEPLOYMENT COMPATIBILITY CHECK for my MarvelVerse website.

THIS IS A VERY IMPORTANT ONE-GO TASK.

DO NOT make these changes one by one and stop after completing only one issue.

Analyze the complete project first, understand how all existing features work together, then implement ALL required fixes and improvements as one complete task. After implementation, test the entire application and verify that it works correctly in a production environment.

My current reference website is:

https://marvelverse1.lovable.app

This existing website is the visual and functional reference for the final website.

The current website is absolutely fantastic in terms of design, appearance, pages, layout, theme, features, navigation, movie information, Story Explorer, tracker, search, account system, and the overall MarvelVerse experience.

I WANT TO KEEP IT.

DO NOT redesign it.

DO NOT create a simplified version.

DO NOT create a different version with a similar idea.

DO NOT remove features.

DO NOT replace working features with basic placeholder features.

DO NOT change the premium visual identity.

DO NOT change the overall UI unless a small technical adjustment is absolutely necessary to fix a bug.

The final website should preserve the existing MarvelVerse website as closely as possible. The final result should look and behave like the current reference website, while fixing all the production, authentication, persistence, synchronization, security, and deployment problems described below.

The goal is to create a production-ready final version of the same website that works correctly in Lovable, GitHub, Vercel, and on the final custom domain.

==================================================

SECTION 1 — PRESERVE THE EXISTING WEBSITE

==================================================

First, carefully inspect and understand the existing project and the reference website.

Preserve all existing functionality, including but not limited to:

- Homepage

- Hero section

- Movie browsing

- Series browsing

- Search

- Movie details

- Series details

- Episode details

- Story Explorer

- Movie summaries

- Detailed explanations

- Character Analysis

- Easter Eggs

- Timeline information

- Multiverse information

- Comic references

- Reviews

- Watch Tracker

- Watch statuses

- Statistics

- Achievements

- Quizzes

- Account functionality

- Authentication

- TMDb integration

- Posters

- Backdrops

- Cast information

- Trailers

- Existing navigation

- Existing animations

- Existing responsive design

- Existing premium styling

- All other currently existing features

Do not assume that a feature can be removed just because it is not specifically mentioned again in this prompt.

The existing website is the source of truth for the desired product experience.

The purpose of this task is to FIX and HARDEN the existing product, not to redesign or downgrade it.

==================================================

SECTION 2 — COMPLETE PROJECT AUDIT BEFORE MAKING CHANGES

==================================================

Before implementing fixes, perform a complete technical audit of the project.

Audit:

- Every page

- Every route

- Every button

- Every interactive component

- Every API call

- Every authentication flow

- Every database query

- Every server function

- Every client-side data store

- Every local storage usage

- Every session usage

- Every environment variable

- Every middleware

- Every server entry point

- Every SSR-related file

- Every Vite configuration

- Every TanStack Start configuration

- Every build configuration

- Every deployment configuration

- Every TMDb integration

- Every tracker feature

- Every watch status

- Every account action

- Every search interaction

- Every loading state

- Every error state

Identify the actual root causes of any issues.

Do not hide errors with generic error pages or temporary workarounds.

Do not simply catch an error and pretend the application is fixed.

Fix the underlying cause.

Do not leave dead code, broken middleware, unused deployment code, or incompatible production configuration behind.

==================================================

SECTION 3 — CRITICAL VERCEL DEPLOYMENT PROBLEM

==================================================

This is one of the highest-priority problems.

The website may look and work correctly inside Lovable, but after I connect the project to GitHub and deploy it on Vercel, the deployed website has previously failed and displayed messages such as:

"This page didn't load"

or a blank/error page.

I have attempted manual fixes before, but the problem was not reliably solved.

Therefore, you must inspect the complete application architecture and make the project genuinely production-compatible.

Do not only optimize the Lovable preview.

The application must work after a real production build and deployment.

Carefully check for problems involving:

- TanStack Start

- SSR

- Server entry

- Server middleware

- Nitro compatibility

- Vite

- Vercel serverless runtime

- Edge runtime compatibility

- Node runtime compatibility

- Dynamic imports

- Browser-only APIs used during SSR

- window usage during server rendering

- document usage during server rendering

- localStorage usage during server rendering

- sessionStorage usage during server rendering

- navigator usage during server rendering

- authentication code running before the browser is available

- environment variables

- missing production secrets

- incorrect public environment variables

- incorrect server-only environment variables

- broken routes

- route generation

- static assets

- dynamic routes

- hydration

- production-only dependency problems

- package compatibility

- build output configuration

- server functions

- API routes

- fallback routes

Make sure all browser-only code is protected and only runs on the client.

Make sure all server-side code works in the Vercel production environment.

Make sure the production deployment configuration is correct for the actual framework and architecture used by this project.

DO NOT convert the project into a completely different framework unless absolutely necessary and unless all existing functionality and design can be preserved exactly.

The preferred solution is to properly fix the existing architecture.

==================================================

SECTION 4 — REQUIRED PRODUCTION BUILD VERIFICATION

==================================================

Before marking the work complete, perform the equivalent of a complete production validation.

Verify that:

1. Dependencies install successfully.

2. The application builds successfully.

3. There are no TypeScript compilation errors.

4. There are no critical lint/runtime errors.

5. The production server starts successfully.

6. The homepage loads successfully.

7. Important routes load successfully.

8. Refreshing a route does not cause a server error.

9. Directly opening a route does not cause a 404 or server failure.

10. Authentication does not crash SSR.

11. The tracker does not crash after deployment.

12. Environment variables are correctly handled.

13. The deployed production application does not show "This page didn't load".

14. There is no blank screen.

15. There is no production-only 500 error.

Do not consider the work complete until the production architecture has been checked carefully.

The final GitHub repository must be ready to connect directly to Vercel and deploy successfully.

==================================================

SECTION 5 — CRITICAL SIGN-IN PERSISTENCE BUG

==================================================

There is another very serious problem.

Currently, I can sign in, mark movies as watched, and see them correctly in the tracker.

However, after some time, or after closing the Chrome browser/tab and opening the website again, my previously saved data may no longer appear.

This is unacceptable.

The application must distinguish between temporary UI state and permanent user data.

A signed-in user's important data must NOT exist only in:

- React component state

- Zustand/in-memory state

- temporary session state

- localStorage as the only source of truth

- browser memory

For an authenticated user, important account data must be permanently stored in the project's persistent cloud database and associated with that specific authenticated user.

==================================================

SECTION 6 — PERMANENT SIGNED-IN USER DATA

==================================================

When a user signs in with Google, email, or any supported authentication method, the application must securely identify that user using their authenticated account identity.

The user's saved data must then be associated with that authenticated user.

For example:

User signs in with Account A.

User marks:

- Avengers: Infinity War as Watched

- Avengers: Endgame as Favorite

- Loki as Watching

- Another movie as Watch Later

That data must be permanently associated with Account A.

If the user:

- Refreshes the page

- Closes a tab

- Closes Chrome

- Restarts the browser

- Returns tomorrow

- Logs out

- Logs back in

and uses the same Account A, all of their saved data must be restored correctly.

Do not reset their tracker to empty.

Do not show default data instead of their saved data.

Do not overwrite their real cloud data with an empty local state.

Do not create a new anonymous data profile every time they sign in.

The authenticated user's database record must remain the source of truth.

==================================================

SECTION 7 — CROSS-DEVICE DATA SYNCHRONIZATION

==================================================

Cross-device synchronization is mandatory for signed-in users.

Example test:

I sign into MarvelVerse on my phone using my Google account.

I mark:

Avengers: Infinity War = Watched.

I close the browser.

Then I open MarvelVerse on my laptop.

I sign in using the exact same Google/email account.

Avengers: Infinity War must already appear as Watched.

The tracker must show the same saved data.

If I then mark another movie as Favorite on the laptop, the same data should become available when I use the same account on my phone.

The same authenticated account must have the same account data regardless of device.

This applies to all relevant user data, including:

- Watched movies

- Watched series

- Watched episodes

- Watching

- Rewatching

- Favorites

- Masterpieces

- Watch Later

- Recommendations

- Ratings

- Reviews

- Profile information

- Username

- Achievements

- Statistics

- Watch progress

- Other account-specific saved information

The database must be the authoritative persistent source for authenticated users.

Do not attempt to implement cross-device synchronization using only localStorage.

==================================================

SECTION 8 — PREVENT EMPTY STATE FROM OVERWRITING CLOUD DATA

==================================================

Carefully check the application's data initialization flow.

A common problem may be happening where:

1. The application initially loads an empty local state.

2. Authentication has not finished restoring.

3. Database data has not finished loading.

4. The application assumes the empty state is correct.

5. The empty state is then saved to the database.

6. The user's real data is accidentally overwritten.

Prevent this.

Implement a robust initialization sequence.

The application should clearly distinguish between:

- Authentication loading

- Authentication unavailable

- User signed out

- Guest mode

- Authenticated user with data loading

- Authenticated user with no data

- Data loaded successfully

- Data loading failed

Do not save default or empty state back to the database until the application knows the real user data has been loaded correctly.

Use proper loading states and synchronization logic.

==================================================

SECTION 9 — AUTHENTICATION SESSION PERSISTENCE

==================================================

Fix authentication session handling.

When an authenticated user returns to the same device, the application should correctly restore their session according to the authentication provider's supported secure persistence mechanism.

Do not unnecessarily force the user to sign in every time they close and reopen the browser.

When the session is valid:

- Restore the session.

- Restore the authenticated user.

- Load the user's cloud data.

- Render the correct tracker and account information.

If the session has genuinely expired or been revoked, handle that correctly and ask the user to sign in again.

Do not confuse a valid restored session with a new user.

==================================================

SECTION 10 — ACCOUNT BUTTON AND ACCOUNT MENU

==================================================

There is an Account button in the top-right area of the website.

Keep the existing design and header structure.

When a user clicks the Account button, make the functionality complete and reliable.

For a user who is NOT signed in, provide appropriate options such as:

- Sign In

- Continue as Guest / Guest Mode

For a signed-in user, provide an appropriate account menu containing:

- Profile / My Account

- Username

- Settings

- My Reviews

- Watch Tracker or Watch Progress

- Achievements, if already supported

- Sign Out / Log Out

Do not overcrowd the menu unnecessarily.

Keep it visually consistent with the current premium MarvelVerse design.

Do not redesign the header.

Do not replace the current Account button with a completely different design unless technically necessary.

==================================================

SECTION 11 — USERNAME SYSTEM

==================================================

Ensure the authenticated account can have a username.

The user should be able to create or edit their username if this is already part of the product direction.

The username should be stored permanently with the authenticated user's profile.

When the same user signs in on another device, the same username should appear.

The username must not be stored only in temporary browser state.

If usernames are intended to be publicly visible in reviews or community areas, use the stored username consistently.

Handle username uniqueness appropriately if the existing architecture supports public usernames.

==================================================

SECTION 12 — SETTINGS

==================================================

The Account area should provide access to Settings.

Settings should persist appropriately.

At minimum, preserve and correctly handle existing settings.

If the existing website includes or is intended to include settings such as:

- Spoiler protection

- Notifications

- Privacy

- Theme

- Account preferences

make sure the settings system works correctly and does not reset unnecessarily.

For signed-in users, account-level preferences that should synchronize across devices should be stored with the user account.

==================================================

SECTION 13 — MY REVIEWS

==================================================

The Account/Profile area should provide a reliable way for the user to see their reviews.

The user should be able to see:

- The movie/series/episode reviewed

- Poster or relevant visual

- Their rating

- Their review text

- Review date

- Edit option, if supported

- Delete option, if supported

The review must belong to the authenticated user and must persist across sessions and devices.

If I write a review on my phone using Account A, I should be able to see that same review when I sign in with Account A on my laptop.

Do not make reviews device-specific for authenticated users.

==================================================

SECTION 14 — GUEST MODE

==================================================

Add or properly fix a Guest Mode option.

A person should be able to use MarvelVerse without signing in.

Guest Mode should allow access to the normal experience and relevant features that do not require a cloud account.

A guest should be able to:

- Browse movies

- Browse series

- Search

- Use Story Explorer

- Mark movies/shows as watched

- Use the tracker

- Save relevant guest preferences locally

Guest data should persist on that same device/browser.

Example:

1. I open MarvelVerse.

2. I choose Guest Mode.

3. I mark Avengers: Infinity War as Watched.

4. It appears in my Tracker.

5. I close Chrome.

6. I reopen Chrome on the same device.

7. I open MarvelVerse again.

The guest's saved data should still be present.

It should not reset simply because the tab or browser was closed.

==================================================

SECTION 15 — GUEST MODE DATA RULES

==================================================

Guest Mode and signed-in mode must be clearly separated.

Guest Mode:

- Data is stored locally on the user's current device/browser.

- Cross-device synchronization is not required.

- Closing and reopening the browser should not automatically erase data.

- Data belongs to the local guest profile.

Authenticated Mode:

- Data belongs to the authenticated account.

- Data is stored persistently in the cloud/database.

- Data synchronizes across devices using the same account.

Do not accidentally mix Guest A's data with another user's authenticated account.

Do not show one user's guest data to another user.

==================================================

SECTION 16 — GUEST TO SIGNED-IN TRANSITION

==================================================

Handle the transition from Guest Mode to a signed-in account safely.

If a guest has accumulated useful tracker data and later signs in, do not silently destroy the guest's data.

If appropriate, provide a safe merge/import behavior.

For example:

"Would you like to keep/import your guest tracker data?"

Only merge data carefully.

Do not overwrite existing cloud data with empty or duplicate data.

If a merge occurs, resolve duplicates intelligently.

For example, the same movie should not appear as two separate duplicate tracker records.

==================================================

SECTION 17 — WATCH TRACKER DATA MODEL

==================================================

Audit the Watch Tracker implementation carefully.

Ensure watch status changes persist correctly.

The application should support the statuses and tracker behavior already present in the existing website.

Where applicable, support statuses such as:

- Not Watched

- Watching

- Watched

- Rewatching

- Favorite

- Masterpiece

- Watch Later

- Recommended

Make sure each status change is:

1. Updated immediately in the UI.

2. Saved persistently for authenticated users.

3. Restored after page refresh.

4. Restored after browser restart.

5. Available on another device for the same account.

6. Correctly displayed in Tracker sections.

Do not create inconsistent duplicate status records for the same user and the same content item.

Use a reliable unique identifier for content, such as the appropriate TMDb/media identifier combined with content type where necessary.

==================================================

SECTION 18 — TRACKER END-TO-END TEST

==================================================

Before completion, test this entire signed-in flow:

TEST A:

1. Open the website.

2. Sign in using Account A.

3. Mark multiple movies as Watched.

4. Mark another item as Favorite.

5. Add another item to Watch Later.

6. Confirm all items appear in the correct tracker sections.

7. Refresh the website.

8. Confirm everything remains.

9. Navigate to different pages.

10. Return to Tracker.

11. Confirm everything remains.

12. Close the browser.

13. Reopen the website.

14. Restore or sign into Account A.

15. Confirm all original data returns.

16. Sign into Account A from another browser/device.

17. Confirm the same data appears.

18. Add a new item on the second device.

19. Confirm the new data persists for Account A.

TEST B:

1. Use Guest Mode.

2. Mark several movies/shows.

3. Confirm Tracker works.

4. Refresh.

5. Confirm data remains.

6. Close the browser.

7. Reopen on the same device.

8. Confirm data remains.

==================================================

SECTION 19 — SECURITY AUDIT

==================================================

Perform a proper security audit of the application.

Check the security issues currently reported by the project/platform.

Identify the actual security concerns instead of ignoring warnings.

Check:

- Authentication security

- Authorization

- User data access

- Database security

- Row Level Security, if Supabase is used

- Public versus secret API keys

- Environment variables

- API key exposure

- Client-side secrets

- Server-side secrets

- Unauthorized database writes

- Unauthorized database reads

- User ID spoofing

- XSS risks

- Unsafe HTML rendering

- Input validation

- Search input handling

- Review input handling

- Server function security

- API endpoint authorization

If Supabase is used, make sure the database policies ensure that authenticated users can only read and modify their own private account data unless data is intentionally public.

Do not expose service-role or secret credentials to the frontend.

Fix real security problems without breaking the existing application.

==================================================

SECTION 20 — SSR AND HYDRATION SAFETY

==================================================

Because this project uses a modern React/TanStack architecture, carefully audit server rendering and hydration.

Ensure:

- No direct window access during SSR.

- No direct document access during SSR.

- No localStorage access during SSR.

- No sessionStorage access during SSR.

- No browser-only authentication initialization on the server.

- No server/client markup mismatch.

- No hydration warnings.

- No browser extension assumptions.

- No random values causing inconsistent SSR output.

- No date/time output causing unnecessary hydration mismatches.

- No client-only content incorrectly rendered during SSR.

Use proper client boundaries or browser guards where necessary.

Do not disable SSR globally just to hide a problem unless absolutely necessary for a specific component.

Preserve the existing architecture and performance as much as possible.

==================================================

SECTION 21 — TMDB AND EXTERNAL API RELIABILITY

==================================================

Do not break the existing TMDb integration.

Audit TMDb requests and make them production-safe.

Ensure:

- API requests use the correct environment variables.

- Missing environment variables fail gracefully.

- Network errors are handled.

- Missing images do not break the UI.

- Missing trailers do not crash the page.

- Rate-limited responses are handled appropriately.

- Production deployment uses the correct API configuration.

- No secret API credentials are exposed improperly.

Keep the existing movie and series information experience intact.

==================================================

SECTION 22 — SEARCH, STORY EXPLORER, AND EXISTING FEATURES

==================================================

Do not remove or simplify existing functionality.

The following existing systems are important and must remain intact:

Search:

- Preserve existing search behavior.

- Do not break search during authentication or deployment fixes.

Story Explorer:

- Preserve the existing Story Explorer experience.

- Do not remove summaries, explanations, character information, timeline information, connections, or other existing sections.

Tracker:

- Fix persistence without changing the visual experience unnecessarily.

Movie/Series Pages:

- Preserve the current layout and functionality.

Reviews:

- Preserve existing review functionality while ensuring authenticated user reviews persist correctly.

Quizzes:

- Preserve existing quiz functionality.

Timeline:

- Preserve existing timeline functionality.

Achievements:

- Preserve existing achievement functionality.

Statistics:

- Preserve existing statistics functionality.

Account:

- Improve functionality and persistence without redesigning the entire application.

==================================================

SECTION 23 — PERFORMANCE

==================================================

While fixing the application, maintain or improve performance.

Check for:

- Unnecessary duplicate API calls

- Duplicate database queries

- Repeated authentication initialization

- Infinite request loops

- Infinite re-render loops

- Data synchronization loops

- Unnecessary full-page reloads

- Excessive localStorage writes

- Excessive database writes

- Slow tracker loading

- Blocking loading behavior

Use appropriate:

- Caching

- Memoization

- Lazy loading

- Query caching

- Optimistic updates where appropriate

- Error handling

- Loading states

Do not make the application slower while fixing persistence.

==================================================

SECTION 24 — ERROR HANDLING

==================================================

Implement useful error handling throughout the application.

Do not leave users staring at blank screens.

Where appropriate:

- Show loading indicators.

- Show skeleton loaders.

- Show meaningful retry options.

- Show safe fallback UI.

- Log real errors appropriately for debugging.

However, do not hide a serious production error behind a generic fallback and call it fixed.

The actual error must be investigated and corrected.

==================================================

SECTION 25 — VERCEL READINESS

==================================================

THIS SECTION IS CRITICAL.

I will publish the project from Lovable, connect it to GitHub, and deploy it on Vercel.

The final project must therefore be genuinely ready for that workflow.

Ensure that:

- package.json contains correct scripts.

- The build command works.

- The correct output/deployment architecture is used.

- Required dependencies are included.

- Environment variables required in production are clearly supported.

- No Lovable-preview-only assumptions remain.

- No development-only configuration is required to run production.

- The application can build from a clean install.

- The application can deploy from GitHub.

- The Vercel deployment can load the homepage.

- Direct routes work after deployment.

- Authentication works after deployment.

- Database connections work after deployment.

- TMDb functionality works after deployment.

DO NOT say "it should work on Vercel" without checking the actual technical reasons it could fail.

Actively inspect the project's deployment architecture and fix incompatibilities.

==================================================

SECTION 26 — FINAL QUALITY ASSURANCE

==================================================

Before declaring this task complete, perform a complete quality assurance pass.

Test:

HOMEPAGE:

- Loads successfully

- No blank page

- Navigation works

AUTHENTICATION:

- Sign in works

- Session restoration works

- Sign out works

- Same account restores correct data

ACCOUNT:

- Account menu works

- Settings work

- Profile works

- Username persists

- My Reviews works

GUEST MODE:

- Can enter Guest Mode

- Tracker works

- Data persists after refresh

- Data persists after browser restart on the same device

TRACKER:

- Watched items persist

- Favorites persist

- Watch Later persists

- Correct sections display correct items

- No duplicate records

CROSS-DEVICE:

- Same account shows same data on different devices

- New data synchronizes correctly

MOVIES:

- Movie pages load

- Posters load

- Details load

- Cast loads

- Existing features remain

SERIES:

- Series pages load

- Episode pages load

- Existing features remain

STORY EXPLORER:

- Loads correctly

- Existing content/features remain

- No production crash

SEARCH:

- Search works correctly

- No broken interactions

REVIEWS:

- Create works

- Persist works

- Restore works

- Cross-device behavior works for the same account

PRODUCTION:

- Production build succeeds

- No TypeScript errors

- No critical runtime errors

- No SSR crash

- No hydration errors

- No broken routes

- No blank screen

- No "This page didn't load" error

- No known deployment-breaking configuration

==================================================

FINAL INSTRUCTION — DO NOT CHANGE THE WEBSITE

==================================================

The final product must remain the same MarvelVerse website in terms of overall design, premium look, theme, layout, navigation, and existing functionality.

DO NOT redesign the homepage.

DO NOT change the visual identity.

DO NOT remove Story Explorer.

DO NOT remove Tracker.

DO NOT remove Search.

DO NOT remove Quizzes.

DO NOT remove Reviews.

DO NOT remove existing movie/series functionality.

DO NOT create a basic replacement website.

DO NOT create a simplified clone.

Instead, preserve the original website and repair the underlying technical architecture.

THE FINAL GOAL IS:

Create a production-ready version of the existing MarvelVerse website that looks and behaves like the original reference website, keeps all existing features, permanently saves authenticated user data, synchronizes that data across devices for the same account, provides persistent Guest Mode on the same device, provides a reliable Account menu with Sign In, Settings and Sign Out as appropriate, fixes security problems, and deploys successfully from GitHub to Vercel without the previous "This page didn't load" or blank-page production failure.

ALL OF THE REQUIREMENTS IN THIS PROMPT MUST BE IMPLEMENTED AS ONE COMPLETE TASK.

Do not stop after fixing only one part.

Do not make partial changes and ask me to test each small feature separately.

First audit the project completely.

Then implement all necessary fixes.

Then perform a complete production-readiness check.

Then verify that the final application is ready to publish, connect to GitHub, and deploy on Vercel.

THE MOST IMPORTANT RULE IS THAT THE FINAL WEBSITE MUST KEEP THE EXISTING WEBSITE'S DESIGN AND FEATURES WHILE FIXING ALL OF THE PERSISTENCE, CROSS-DEVICE SYNCHRONIZATION, AUTHENTICATION, GUEST MODE, SECURITY, SSR, BUILD, AND VERCEL DEPLOYMENT PROBLEMS.

This project was built with [Lovable](https://lovable.dev).

**Live app**: https://marvelversenew.lovable.app

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/3be2fa22-be1d-48de-81bd-852060d4efd1).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
