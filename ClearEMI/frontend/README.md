This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

## Gmail sending test setup

Direct Gmail sending uses Google Identity Services' browser token flow. The app
requests only `https://www.googleapis.com/auth/gmail.send`; it keeps the access
token in page memory and does not call Gmail inbox or message-list endpoints.

1. In Google Cloud Console, select the project, enable the Gmail API, and create
   a **Web application** OAuth client.
2. Configure the OAuth consent screen for testing and add each judge and teammate
   by their Google account email under **Test users**. Test users must use one of
   those accounts when the app prompts them.
3. Add `http://localhost:3000` (and the deployed app origin, if used) as an
   authorized JavaScript origin on the OAuth client.
4. Put the client ID in `ClearEMI/frontend/.env.local`:

   ```env
   NEXT_PUBLIC_GOOGLE_CLIENT_ID=your-web-client-id.apps.googleusercontent.com
   ```

Restart the frontend after changing the environment file. Users outside the
test-user list can still open the unsigned prefilled draft and download the PDF.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
