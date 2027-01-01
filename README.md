# Resume Autofill

A Safari extension that fills out job applications for you, so you don't have to type your name, work history and LinkedIn link into another form again.

You save your info once, open an application and click a button. Right now it works on around 8 out of 10 applications I try it on. It never submits anything for you, so you always get to check it first.

<img src="docs/screenshots/popup.png" width="288" alt="The popup, with a button for each profile and a warning that you already applied to this company">

## Filling out applications

It does text boxes, dropdowns, checkboxes, work history and languages, and it attaches your resume too. Whatever it filled gets a green outline. Blue means it changed something that was already there, and amber means you need to look at it.

<img src="docs/screenshots/form.png" width="760" alt="A filled application with green, blue and amber outlines around the answers">

On job sites like Greenhouse, Lever, Workday and Ashby it can start filling as soon as the page loads. You can turn that off if you'd rather click the button yourself.

You can have more than one profile, which helps if you're applying to different kinds of jobs. Each one has its own resume, its own answers and its own color.

If you don't want to type a whole profile out, upload your resume as a PDF and it pulls out your details, jobs and languages. You get to go through what it found before anything is added.

## Keeping track of them

Every application you fill gets saved to a list with the company, role and date. From there you can change the status, write notes, search, or export it all to a CSV.

<img src="docs/screenshots/applications.png" width="760" alt="The Applications page, with follow-ups at the top and the list of applications below">

If you applied two weeks ago and nothing has happened since, it reminds you to follow up. It also tells you if you've already applied to a company when you're on one of their applications, because it's easy to lose track.

## Saving your info

Safari kept resetting and wiping my profiles, so the Mac app now keeps a backup. You can also make an account to sync everything, or skip that and use it as a guest.

## Installing it

It's not on the App Store, so you have to build it yourself. You need Xcode and a Mac on macOS 27, which is the only version I've tried it on.

1. Download the project:

   ```bash
   git clone https://github.com/BaharAbbasiDelvand/safariAutofillExtension.git
   cd safariAutofillExtension
   ```

2. Open `extension/config.js` and make both values empty (`""`). Those are for my own sync setup. Everything else works without them, or you can add your own (see below).

3. Build it. This also opens the app when it's done:

   ```bash
   ./scripts/build-safari.sh
   ```

4. In Safari, go to Settings > Advanced and turn on "Show features for web developers". Then go to the Developer tab and turn on "Allow unsigned extensions".

5. Go to Settings > Extensions and turn on Resume Autofill. When Safari asks which websites it can use, allow the job sites you apply on, or all of them if you don't want to be asked every time.

Safari turns off unsigned extensions every time you quit it, so you'd have to redo step 4. Signing it should fix that. Add your Apple ID in Xcode under Settings > Accounts before you build, and the script will use it.

### Setting up sync

This part is optional. Sync uses Supabase, and the free plan is enough. The steps are in [supabase/README.md](supabase/README.md). Once your project URL and publishable key are in `extension/config.js`, build it again and the popup will let you make an account.

The names and companies in the screenshots are made up.
