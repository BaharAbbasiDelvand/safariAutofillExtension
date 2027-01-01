# Resume Autofill

A Safari extension that fills out job applications for you, so you don't have to type your name, work history and LinkedIn link into another form again.

You save your info once, open an application and click a button. Right now it works on around 8 out of 10 applications I try it on. It never submits anything for you, so you always get to check it first.

<img src="docs/screenshots/popup.png" width="288" alt="The popup, with a button for each profile and a warning that you already applied to this company">

## Filling out applications

It does text boxes, dropdowns, checkboxes, work history and languages, and it attaches your resume too. Whatever it filled gets a green outline. Blue means it changed something that was already there, and amber means you need to look at it.

<img src="docs/screenshots/form.png" width="760" alt="A filled application with green, blue and amber outlines around the answers">

On job sites like Greenhouse, Lever, Workday and Ashby it can start filling as soon as the page loads. You can turn that off if you'd rather click the button yourself.

You can have more than one profile, which helps if you're applying to different kinds of jobs. Each one has its own resume, its own answers and its own color.

If you don't want to type a whole profile out, upload your resume (PDF or Word) and it pulls out your details, jobs and languages. You get to go through what it found before anything is added.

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

2. Build it. This also opens the app when it's done:

   ```bash
   ./scripts/build-safari.sh
   ```

3. In Safari, go to Settings > Advanced and turn on "Show features for web developers". Then go to the Developer tab and turn on "Allow unsigned extensions".

4. Go to Settings > Extensions and turn on Resume Autofill. When Safari asks which websites it can use, allow the job sites you apply on, or all of them if you don't want to be asked every time.

Safari turns off unsigned extensions every time you quit it, so you'd have to redo step 3. Signing it should fix that. Add your Apple ID in Xcode under Settings > Accounts before you build, and the script will use it.

### Setting up sync

This part is optional and everything else works without it. Sync uses Supabase, and the free plan is enough. The steps are in [supabase/README.md](supabase/README.md). Your project URL and key go in a file called `config.local.js`, which git ignores so it stays on your Mac. After that, build it again and the popup will let you make an account.

## How it works

Every job site names its boxes differently, so for each one it looks at the label, the placeholder and whatever else the page says about it, then matches that to something in your profile. If it can't tell what a required question is asking, it leaves it blank and marks it instead of guessing.

Workday was the annoying one. Its dropdowns aren't real dropdowns, so the extension has to open the menu, scroll until it finds the right option and click it like a person would.

The extension is plain JavaScript with no frameworks. There's also a small Mac app in Swift, which Safari needs anyway, and it's what reads your resume and keeps the backup. Sync is a Supabase database where each account can only see its own data. If you use it on two Macs, it merges the changes so the newest status and notes win.

The main code is in `extension/`, the Mac app is in `safari/` and the database setup is in `supabase/`.

## Testing it

The tests only need Node:

```bash
for file in test/*.test.js; do node "$file"; done
```

There are also practice forms in `test/`, so you can try the filling part without opening a real application. Run this from the project folder:

```bash
python3 -m http.server 8765
```

Then open [localhost:8765/test/demo-form.html](http://localhost:8765/test/demo-form.html) and it fills itself in with a fake person.

The names and companies in the screenshots are made up.
