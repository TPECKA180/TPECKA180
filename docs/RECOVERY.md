# Backup and recovery

The repository's Git history is the source backup. The monthly `Archive website snapshot` workflow also packages the complete validated `dist/` website and stores it as a GitHub Release asset. Run it manually from **Actions → Archive website snapshot → Run workflow** to create an extra snapshot.

To restore the public mirror:

1. Restore the desired source commit in `TPECKA180/TPECKA180`.
2. Open **Actions → Sync public data and publish Pages → Run workflow**. The build re-reads public feeds, retains the latest saved data when a source fails, validates all 270 pages, then deploys.
3. If Pages settings were lost, set **Settings → Pages → Build and deployment → Source → GitHub Actions**.
4. If restoring only a release snapshot, extract its contents into the Pages artifact and deploy with a Pages workflow; its static pages do not need a server process.

The root profile `README.md`, ChatGPT Site, its verification codes, and its own update path remain separate. Restoring one mirror does not require the other to be online.
