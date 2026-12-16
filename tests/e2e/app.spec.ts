import { expect, test } from "@playwright/test";
import { CODY, PARTNER, STRANGER, pool, resetDb, signInAs } from "./auth";

test.beforeEach(async () => {
  await resetDb();
});

test.afterAll(async () => {
  await pool.end();
});

test("signed-out visitors are sent to the login page", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveURL(/\/login/);
  await expect(page.getByRole("button", { name: "Continue with Google" })).toBeVisible();
});

test("an account that isn't on the allowlist is refused", async ({ page, context }) => {
  await signInAs(context, STRANGER);
  await page.goto("/");
  await expect(page).toHaveURL(/\/denied/);
  await expect(page.getByRole("heading", { name: "This list is private" })).toBeVisible();
});

test("add an idea, see who added it, and the partner sees it too", async ({ page, context, browser }) => {
  await signInAs(context, CODY);
  await page.goto("/");
  await expect(page.getByText("Start the list")).toBeVisible();

  await page.getByRole("link", { name: "Add", exact: true }).click();
  await page.getByLabel("What's the idea?").fill("Ramen at Kinton");
  await page.getByRole("button", { name: "Add idea" }).click();
  await expect(page.getByText("Pick at least one category")).toBeVisible();
  await page.getByRole("button", { name: /Food spot/ }).click();
  await page.getByRole("button", { name: "Add idea" }).click();

  await expect(page.getByRole("heading", { name: "Ramen at Kinton" })).toBeVisible();
  await expect(page.getByText("Added by you")).toBeVisible();

  const other = await browser.newContext();
  await signInAs(other, PARTNER);
  const p2 = await other.newPage();
  await p2.goto("/");
  const card = p2.getByRole("link", { name: /Ramen at Kinton/ });
  await expect(card).toBeVisible();
  await expect(card).toContainText("Cody");
  await other.close();
});

test("mark a date done twice keeps the idea and both history entries", async ({ page, context }) => {
  const me = await signInAs(context, CODY);
  const cat = await pool.query(`select id from category where name = 'Activity'`);
  const idea = await pool.query(`insert into idea (title, created_by) values ('Bowling', $1) returning id`, [me]);
  await pool.query(`insert into idea_category (idea_id, category_id) values ($1, $2)`, [idea.rows[0].id, cat.rows[0].id]);

  await page.goto(`/ideas/${idea.rows[0].id}`);
  await page.getByRole("button", { name: "Mark as done" }).click();
  await page.getByRole("radio", { name: "4 stars" }).click();
  await page.getByLabel("Notes").fill("Cody won");
  await page.getByRole("dialog").getByRole("button", { name: "Mark as done" }).click();
  await page.getByRole("button", { name: "Skip for now" }).click();
  await expect(page.getByRole("heading", { name: "Done once" })).toBeVisible();

  await page.getByRole("button", { name: "Do it again" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Mark as done" }).click();
  await page.getByRole("button", { name: "Skip for now" }).click();
  await expect(page.getByRole("heading", { name: "Done 2 times" })).toBeVisible();

  await page.goto("/");
  await expect(page.getByRole("link", { name: /Bowling/ })).toContainText("Done 2×");
});

test("filters narrow the list and the surprise picker respects them", async ({ page, context }) => {
  const me = await signInAs(context, CODY);
  const cats = Object.fromEntries((await pool.query(`select id, name from category`)).rows.map((r) => [r.name, r.id]));
  async function add(title: string, cat: string, done = false) {
    const r = await pool.query(`insert into idea (title, created_by) values ($1, $2) returning id`, [title, me]);
    await pool.query(`insert into idea_category (idea_id, category_id) values ($1, $2)`, [r.rows[0].id, cats[cat]]);
    if (done) await pool.query(`insert into completion (idea_id, done_on, marked_by) values ($1, current_date, $2)`, [r.rows[0].id, me]);
  }
  await add("Taco crawl", "Food spot");
  await add("Old sushi place", "Food spot", true);
  await add("Mini golf", "Activity");

  await page.goto(`/?cat=${cats["Food spot"]}&status=todo`);
  await expect(page.getByRole("link", { name: /Taco crawl/ })).toBeVisible();
  await expect(page.getByRole("link", { name: /Old sushi place/ })).toHaveCount(0);
  await expect(page.getByRole("link", { name: /Mini golf/ })).toHaveCount(0);

  await page.getByRole("link", { name: "Surprise" }).click();
  await expect(page.getByText(/Picking from\s*1 idea/)).toBeVisible();
  await page.getByRole("button", { name: "Pick a date for us" }).click();
  await expect(page.locator("[aria-live]").getByText("Taco crawl")).toBeVisible();
});

test("deleting an idea moves it to recently deleted and it can be restored", async ({ page, context }) => {
  const me = await signInAs(context, CODY);
  const cat = await pool.query(`select id from category limit 1`);
  const idea = await pool.query(`insert into idea (title, created_by) values ('Picnic', $1) returning id`, [me]);
  await pool.query(`insert into idea_category (idea_id, category_id) values ($1, $2)`, [idea.rows[0].id, cat.rows[0].id]);

  await page.goto(`/ideas/${idea.rows[0].id}`);
  await page.getByRole("button", { name: "Delete idea" }).click();
  await page.getByRole("alertdialog").getByRole("button", { name: "Delete" }).click();
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByRole("link", { name: /Picnic/ })).toHaveCount(0);

  await page.goto("/trash");
  await page.getByRole("button", { name: "Restore" }).click();
  await page.goto("/");
  await expect(page.getByRole("link", { name: /Picnic/ })).toBeVisible();
});

test("every completed date shows up in the memory book, in a list or a grid", async ({ page, context }) => {
  const me = await signInAs(context, CODY);
  const cat = await pool.query(`select id from category where name = 'Food spot'`);
  const idea = await pool.query(`insert into idea (title, created_by) values ('Dumpling night', $1) returning id`, [me]);
  await pool.query(`insert into idea_category (idea_id, category_id) values ($1, $2)`, [idea.rows[0].id, cat.rows[0].id]);
  const done = await pool.query(
    `insert into completion (idea_id, done_on, rating, notes, marked_by) values ($1, '2026-11-20', 5, 'Too many dumplings', $2) returning id`,
    [idea.rows[0].id, me],
  );
  // A second completion without photos still gets a page, with a prompt to add some.
  const noPhotos = await pool.query(`insert into completion (idea_id, done_on, marked_by) values ($1, '2026-12-01', $2) returning id`, [idea.rows[0].id, me]);
  await pool.query(`insert into photo (idea_id, completion_id, blob_url, width, height, uploaded_by) values ($1, $2, 'data:image/gif;base64,R0lGODlhAQABAAAAACw=', 1, 1, $3)`, [
    idea.rows[0].id,
    done.rows[0].id,
    me,
  ]);

  await page.goto("/");
  await page.getByRole("link", { name: "Memories" }).click();
  await expect(page.getByRole("heading", { name: "Memories" })).toBeVisible();
  await expect(page.getByText("2 dates · 1 photo")).toBeVisible();
  await expect(page.getByRole("heading", { name: "November 2026" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "December 2026" })).toBeVisible();
  await expect(page.getByText("Too many dumplings")).toBeVisible();
  await expect(page.getByRole("link", { name: "Add photos from this date" })).toHaveAttribute(
    "href",
    `/ideas/${idea.rows[0].id}#date-${noPhotos.rows[0].id}`,
  );

  // Grid view is remembered on this device.
  await page.getByRole("radio", { name: "Grid view" }).click();
  await expect(page.getByRole("radio", { name: "Grid view" })).toHaveAttribute("aria-checked", "true");
  await expect(page.getByText("Too many dumplings")).toHaveCount(0);
  await expect(page.getByRole("link", { name: /Dumpling night/ })).toHaveCount(2);
  await page.reload();
  await expect(page.getByRole("radio", { name: "Grid view" })).toHaveAttribute("aria-checked", "true");

  // The Jar has its own setting.
  await page.goto("/");
  await expect(page.getByRole("radio", { name: "List view" })).toHaveAttribute("aria-checked", "true");
  await page.getByRole("radio", { name: "Grid view" }).click();
  await expect(page.getByRole("link", { name: /Dumpling night/ })).toBeVisible();
});

test("import a pasted list with category headings", async ({ page, context }) => {
  const me = await signInAs(context, CODY);
  await pool.query(`insert into idea (title, created_by) values ('Mini golf', $1)`, [me]);
  await page.goto("/import");
  await page.getByLabel("Your list").fill("Food spot:\n- Kinton ramen\n- Taco crawl\n\nDay trips:\n• Niagara wine tour\n\nActivity:\n☐ Mini golf");
  await page.getByRole("button", { name: "Review ideas" }).click();
  await expect(page.getByText("Already in the jar")).toBeVisible();
  await expect(page.getByText("New: Day trips")).toBeVisible();
  await page.getByRole("button", { name: "Add 3 ideas" }).click();
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByRole("link", { name: /Kinton ramen/ })).toBeVisible();
  await expect(page.getByRole("link", { name: /Niagara wine tour/ })).toContainText("Day trips");
  const n = await pool.query(`select count(*)::int as n from idea`);
  expect(n.rows[0].n).toBe(4);
});

test("add an idea we've already done and log the past date", async ({ page, context }) => {
  await signInAs(context, CODY);
  await page.goto("/ideas/new");
  await page.getByLabel("What's the idea?").fill("First date at the AGO");
  await page.getByRole("button", { name: /Activity/ }).click();
  await page.getByText("We've already done this").click();
  await page.getByRole("button", { name: "Add and log the date" }).click();
  const sheet = page.getByRole("dialog");
  await expect(sheet.getByText("How was it?")).toBeVisible();
  await sheet.getByLabel("When did you go?").fill("2025-02-14");
  await sheet.getByRole("radio", { name: "5 stars" }).click();
  await sheet.getByRole("button", { name: "Mark as done" }).click();
  await page.getByRole("button", { name: "Skip for now" }).click();
  await expect(page.getByText("Fri, Feb 14, 2025")).toBeVisible();
});

test("bucket list ideas live on their own list with their own memories tab", async ({ page, context }) => {
  await signInAs(context, CODY);
  await page.goto("/?list=bucket");
  await expect(page.getByText("Dream a little bigger.")).toBeVisible();

  await page.getByRole("link", { name: "Add to the bucket list" }).click();
  await expect(page.getByRole("radio", { name: "Bucket list" })).toHaveAttribute("aria-checked", "true");
  await page.getByLabel("What's the idea?").fill("Weekend in Montreal");
  await page.getByRole("button", { name: /Activity/ }).click();
  await page.getByRole("button", { name: "Add idea" }).click();
  await expect(page.getByRole("heading", { name: "Weekend in Montreal" })).toBeVisible();

  await page.goto("/?list=bucket");
  await expect(page.getByRole("heading", { name: "Bucket list" })).toBeVisible();
  await expect(page.getByRole("link", { name: /Weekend in Montreal/ })).toBeVisible();

  await page.getByRole("link", { name: "Date jar" }).click();
  await expect(page.getByRole("heading", { name: "Our ideas" })).toBeVisible();
  await expect(page.getByRole("link", { name: /Weekend in Montreal/ })).toHaveCount(0);

  await page.goto("/memories?list=bucket");
  await expect(page.getByText("Your first big adventure goes here.")).toBeVisible();
});
