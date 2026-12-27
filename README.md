![yink.in — short links, QR codes and analytics](public/og-image.png)

<p align="center">
  <a href="composer.json"><img alt="PHP 8.3+" src="https://img.shields.io/badge/PHP-8.3%2B-777BB4?style=for-the-badge&amp;logo=php&amp;logoColor=white&amp;labelColor=18272F"></a>
  <a href="composer.json"><img alt="Laravel 13" src="https://img.shields.io/badge/Laravel-13-FF2D20?style=for-the-badge&amp;logo=laravel&amp;logoColor=white&amp;labelColor=18272F"></a>
  <a href="https://github.com/glofora/yink.in/stargazers"><img alt="GitHub stars" src="https://img.shields.io/github/stars/glofora/yink.in?style=for-the-badge&amp;logo=github&amp;labelColor=18272F&amp;color=F4BF50"></a>
  <a href="https://github.com/glofora/yink.in/forks"><img alt="GitHub forks" src="https://img.shields.io/github/forks/glofora/yink.in?style=for-the-badge&amp;logo=github&amp;labelColor=18272F&amp;color=00B894"></a>
</p>

<p align="center">
  <a href="https://yink.in"><img src="https://img.shields.io/badge/%E2%96%B6%20%20Try%20yink.in-007F69?style=for-the-badge" height="40" alt="Try yink.in"></a>
</p>

<h1 align="center">yink.in</h1>

<p align="center">Create short links and QR codes, group them by campaign, and see where clicks come from. Add the website tracker to measure pageviews without cookies.</p>

[![CI checks](https://github.com/glofora/yink.in/actions/workflows/tests.yml/badge.svg)](https://github.com/glofora/yink.in/actions/workflows/tests.yml) · [Campaign tags](#one-campaign-three-links) · [API](#create-a-tagged-link-by-api) · [Local setup](#local-setup)

## One campaign, three links

Suppose you’re promoting a workshop. Your newsletter, social post and printed poster all lead to the same registration page. Give each placement its own short link and add the same campaign tag to all three.

| Placement      | Example short link      | Tags                | Example clicks |
| -------------- | ----------------------- | ------------------- | -------------: |
| Newsletter     | `yink.in/workshop-mail` | `workshop` `email`  |             42 |
| Social post    | `yink.in/workshop-post` | `workshop` `social` |             28 |
| Poster QR code | `yink.in/workshop-qr`   | `workshop` `print`  |             15 |

Open **#workshop analytics** to see all **85 clicks**. Open the poster link’s own report to see its 15 clicks. Those 15 clicks also appear under `print`, so adding the totals of overlapping tags would count them twice.

## Add tags and read the report

1. Open [Links](https://yink.in/links) and create or edit a short link.
2. In **Tags**, select an existing tag or type a name and press **Enter**. Repeat for each tag, then save the link.
3. Click **#workshop** on a saved link to filter the list. Select **#workshop analytics** to open the report.
4. Choose the last 24 hours, 7 days, 30 days or all time. Compare traffic sources, countries and devices across the tagged links.

These screenshots use sample data from the workshop example. Select an image to see it at full size.

|                                          Add the campaign and placement tags                                           |                                                                      Filter links by campaign                                                                       |
| :--------------------------------------------------------------------------------------------------------------------: | :-----------------------------------------------------------------------------------------------------------------------------------------------------------------: |
| [![Create short link form with workshop and email selected](docs/images/create-link.png)](docs/images/create-link.png) | [![Links filtered by workshop showing 42 newsletter clicks, 28 social clicks and 15 poster clicks](docs/images/workshop-links.png)](docs/images/workshop-links.png) |

### Read the seven-day trend

The three links received **85 clicks from 68 unique visitors**. The chart shows the busiest day was May 9, with 21 clicks.

[![Workshop tag analytics with the seven-day click trend from May 4 to May 10](docs/images/workshop-analytics.png)](docs/images/workshop-analytics.png)

**Export CSV** downloads the full click history for links currently carrying the tag, even when the chart shows a shorter period. The CSV includes the link code, destination URL, timestamp and campaign fields.

### How tags work

- **Names** can contain up to 50 characters. yink.in trims spaces at the ends, lowercases names and removes commas. Enter each tag separately.
- **Automatic tags** use the destination hostname when you save without tags. For example, `https://www.example.com/events` gets `example.com`.
- **Editing tags** changes which links contribute to a report. Adding a tag includes earlier clicks on that link. Removing it takes the link’s history out of the group.
- **Tags and UTM parameters** serve different purposes. Tags group links in your account. UTM parameters in a URL describe the source, medium or campaign for a visit.

## Create a tagged link by API

Set `YINK_API_KEY` in your shell and replace the example destination with your own URL. Keep the key out of source control.

```sh
curl --request POST https://yink.in/api/v1/links \
  --header "Authorization: Bearer $YINK_API_KEY" \
  --header "Content-Type: application/json" \
  --header "Accept: application/json" \
  --data '{"original_url":"https://example.com/workshop","tags":["workshop","email"]}'
```

Send `tags` as an array of strings. Omitting it uses the same automatic hostname tag as the web form.

## Local setup

Use PHP 8.3 or later, Composer, Node.js 22 and npm. For a fresh installation, run these commands from the repository root.

```sh
composer setup
php artisan serve
```

Open [localhost:8000](http://localhost:8000). The setup script installs dependencies, creates the local environment and SQLite database, runs migrations and builds the frontend. Run `npm run dev` in a second terminal for live frontend updates.

## Verification

Run `composer ci:check` before opening a pull request. It checks frontend formatting, lint, TypeScript, PHP formatting, PHPStan and the test suite. Frontend warnings fail the check.
