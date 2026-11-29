# GOKZ SERVER

A lightweight, GitHub-only public file library. GitHub Pages hosts the website; files and the catalog live in this same repository. No database or external storage service is used.

## 1. Create the repository

1. On GitHub, create a **new public repository** named `gokz-server`.
2. Upload all files from this project, keeping the `files/` folder.
3. In the repository, open **Settings → Pages**.
4. Under **Build and deployment**, choose **Deploy from a branch**.
5. Choose branch `main`, folder `/ (root)`, then Save.
6. Wait for GitHub Pages to publish. Your site will be at `https://YOUR-USERNAME.github.io/gokz-server/`.

## 2. Add a PDF from your phone or PC

1. Open your `gokz-server` repository on GitHub.
2. Open the `files` folder.
3. Choose **Add file → Upload files**.
4. Select your PDF and commit the upload to `main`.
5. Open `files.json` at the repository root and choose Edit.
6. Add a new object inside the `"files"` array, separated from the previous object by a comma.

Example:

```json
{
  "name": "Operating Systems Notes",
  "description": "Semester 5 OS unit notes.",
  "category": "Study Materials",
  "type": "pdf",
  "url": "files/os-notes.pdf",
  "size": "2.4 MB",
  "tags": ["OS", "Semester 5", "Notes"]
}
```

The `url` must match the exact file path and filename, including uppercase/lowercase letters. Commit the change. The new item appears on the public website after GitHub Pages updates.

## 3. Add a useful external link

Add an entry like this to the `files` array:

```json
{
  "name": "Python Documentation",
  "description": "Official Python language documentation.",
  "category": "Useful Links",
  "type": "link",
  "url": "https://docs.python.org/3/",
  "tags": ["Python", "Programming"]
}
```

## 4. Delete a file

Delete its entry from `files.json`. To remove the actual stored file too, open it in the `files/` folder and use GitHub's delete option. Commit both changes.

## Important limitations

- GitHub-only means there is **no custom upload form** on the public website. Uploads happen through GitHub's own authenticated interface.
- Do not put passwords, API tokens, private documents, or confidential material in this public repository.
- Anyone can view and download everything in a public repository, including files in `files/`.
- GitHub has file size and repository usage limits. This is best for modest PDFs and small shared resources, not large video archives.
- The `HGS` key is not used in this GitHub-only version. GitHub account permissions control who can upload or edit files. Keep repository write access limited to trusted accounts.
- GitHub Pages may take a short time to reflect a commit.

## Project files

- `index.html` — website layout
- `style.css` — GOKZ dark/glass visual design
- `app.js` — search, category filter and file rendering
- `files.json` — public file catalog
- `files/` — place PDFs and other small files here
GOKZ~BASE deployment check
