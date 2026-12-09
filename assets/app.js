(function(){
/* SQL Quest engine: game logic (SQL checks, unlock, quiz, level test, projects, certificate, accounts, ads). UI lives in ui.js */
const ic=(n,c)=>`<svg class="ic${c?" "+c:""}" aria-hidden="true"><use href="#i-${n}"/></svg>`;
/* ================= SETTINGS: edit these ================= */
const CONFIG={
  PRICE:"$5",
  // Your Stripe Payment Link (e.g. "https://buy.stripe.com/xxxx"). Empty = button says "coming soon".
  PAYMENT_LINK:"https://buy.stripe.com/28E28q0H6ccO3ga9sg7bW00",
  // Your AdSense publisher ID (e.g. "ca-pub-1234567890123456"). Empty = ad spaces stay hidden.
  ADSENSE_CLIENT:"",
  // Ad unit IDs from AdSense for each space (optional; empty = auto ads only).
  AD_SLOTS:{"top":"","mid":"","side":"","bottom":""},
  // Firebase web config (from the Firebase console). null = use Netlify Identity for accounts.
  FIREBASE:{apiKey:"AIzaSyBQYLRYVT-ihJk6zeB7Ki8YM__gOrk__4A",authDomain:"sql-quest-3b55a.firebaseapp.com",projectId:"sql-quest-3b55a",storageBucket:"sql-quest-3b55a.firebasestorage.app",messagingSenderId:"705579211687",appId:"1:705579211687:web:474f08ed843b4f627ef482"}
};
/* ======================================================== */

/* Owner mode needs its own password (only its SHA-256 hash is stored here), separate from the customers' access code. */
const OWNER_HASH="ee2eec9c8528fc8509fea40a6fc462d1cfebc743ebcb8838f135462e86e25d7b";
const FREE_COUNT=3;
const FREE=[{"t":"SELECT *","k":"Your first query","ex":"SELECT * FROM customers;","body":"\n\u003cp>A \u003cb>database\u003c/b> stores data in \u003cb>tables\u003c/b>. A table looks like a spreadsheet: \u003cb>columns\u003c/b> (id, name, city…) and \u003cb>rows\u003c/b> (one per customer).\u003c/p>\n\u003cp>\u003cb>SQL\u003c/b> (Structured Query Language) is how you ask a database questions. Every question starts with \u003ccode>SELECT\u003c/code>.\u003c/p>\n\u003cpre>\u003ccode>SELECT * FROM table_name;\u003c/code>\u003c/pre>\n\u003cul>\u003cli>\u003ccode>SELECT\u003c/code> = \"show me\"\u003c/li>\u003cli>\u003ccode>*\u003c/code> = \"all columns\"\u003c/li>\u003cli>\u003ccode>FROM customers\u003c/code> = \"from the customers table\"\u003c/li>\u003cli>\u003ccode>;\u003c/code> ends the statement\u003c/li>\u003c/ul>\n\u003cdiv class=\"tip\">SQL keywords are not case-sensitive: \u003ccode>select\u003c/code> works too, but writing them in CAPITALS makes queries easier to read.\u003c/div>","q":[{"t":"Show \u003cb>every column\u003c/b> of the \u003ccode>products\u003c/code> table.","s":"SELECT * FROM products","h":"Same as the example, just change the table name."},{"t":"Show everything in the \u003ccode>orders\u003c/code> table.","s":"SELECT * FROM orders","h":"SELECT * FROM … orders"}]},{"t":"Columns","k":"Pick only what you need","ex":"SELECT name, city FROM customers;","body":"\n\u003cp>Instead of \u003ccode>*\u003c/code>, list the columns you want, separated by commas. They come back in the order you write them.\u003c/p>\n\u003cpre>\u003ccode>SELECT column1, column2 FROM table_name;\u003c/code>\u003c/pre>\n\u003cdiv class=\"tip\">Real tables can have 50+ columns. Choosing only the ones you need makes results readable and queries faster.\u003c/div>","q":[{"t":"Show the \u003ccode>name\u003c/code> and \u003ccode>price\u003c/code> of every product.","s":"SELECT name, price FROM products","h":"SELECT name, price FROM …"},{"t":"Show each customer's \u003ccode>name\u003c/code> and \u003ccode>age\u003c/code>.","s":"SELECT name, age FROM customers","h":"Two columns, comma between them."}]},{"t":"WHERE","k":"Filter rows","ex":"SELECT name, price FROM products WHERE price > 100;","body":"\n\u003cp>\u003ccode>WHERE\u003c/code> keeps only the rows that match a condition.\u003c/p>\n\u003cpre>\u003ccode>SELECT columns FROM table WHERE condition;\u003c/code>\u003c/pre>\n\u003cp>Comparison operators: \u003ccode>=\u003c/code> equal, \u003ccode>&lt;&gt;\u003c/code> or \u003ccode>!=\u003c/code> not equal, \u003ccode>&gt;\u003c/code>, \u003ccode>&lt;\u003c/code>, \u003ccode>&gt;=\u003c/code>, \u003ccode>&lt;=\u003c/code>.\u003c/p>\n\u003cp>Text values go inside \u003cb>single quotes\u003c/b>:\u003c/p>\n\u003cpre>\u003ccode>SELECT * FROM customers WHERE city = 'Paris';\u003c/code>\u003c/pre>\n\u003cdiv class=\"tip\">Text comparisons are case-sensitive here: \u003ccode>'paris'\u003c/code> will not match \u003ccode>'Paris'\u003c/code>.\u003c/div>","q":[{"t":"Show all columns of products that cost \u003cb>less than 100\u003c/b>.","s":"SELECT * FROM products WHERE price \u003c 100","h":"WHERE price \u003c 100"},{"t":"Show the \u003ccode>name\u003c/code> of customers who live in \u003cb>Casablanca\u003c/b>.","s":"SELECT name FROM customers WHERE city = 'Casablanca'","h":"Text needs single quotes: city = 'Casablanca'"},{"t":"Show all columns of the product whose \u003ccode>id\u003c/code> is 5.","s":"SELECT * FROM products WHERE id = 5","h":"WHERE id = 5 (numbers have no quotes)"}]}];
const META=[{"t":"AND / OR","k":"Combine conditions","n":3},{"t":"ORDER BY","k":"Sort and limit","n":3},{"t":"IN · BETWEEN · LIKE","k":"Smarter filters","n":3},{"t":"DISTINCT & AS","k":"Remove duplicates, rename columns","n":3},{"t":"Aggregates","k":"COUNT, SUM, AVG, MIN, MAX","n":4},{"t":"GROUP BY","k":"Totals per group","n":3},{"t":"HAVING","k":"Filter groups","n":2},{"t":"NULL","k":"Missing values","n":2},{"t":"INNER JOIN","k":"Connect two tables","n":3},{"t":"LEFT JOIN","k":"Keep the unmatched rows","n":2},{"t":"Subqueries","k":"A query inside a query","n":3},{"t":"CASE","k":"If / else inside SQL","n":2},{"t":"Change data","k":"INSERT, UPDATE, DELETE","n":3},{"t":"Boss level","k":"Put it all together","n":2},{"t":"Text & numbers","k":"Advanced · built-in functions","n":3},{"t":"COALESCE","k":"Advanced · replace missing values","n":2},{"t":"UNION","k":"Advanced · stack results","n":2},{"t":"Self JOIN","k":"Advanced · join a table to itself","n":2},{"t":"Dates","k":"Advanced · filter and group by time","n":3},{"t":"Top per group","k":"Advanced · derived tables","n":2},{"t":"Analyst boss","k":"Advanced · real reports","n":3}];
const QUIZ=[{"q":"In SELECT * FROM customers, what does * mean?","a":["Only the first row","All columns","The first column","Nothing, it's a comment"],"c":1,"w":"* is a wildcard for every column of the table."},{"q":"Which query shows only the name and city of each customer?","a":["SELECT name city FROM customers","SELECT name, city FROM customers","SELECT * name, city FROM customers","SELECT (name city) customers"],"c":1,"w":"List the columns separated by commas, then FROM and the table."},{"q":"How do you keep only customers from Paris?","a":["WHERE city = Paris","WHERE city = 'Paris'","WHERE 'city' = Paris","FILTER city = 'Paris'"],"c":1,"w":"Text values go in single quotes; column names don't."},{"q":"age > 20 AND city = 'Paris' returns rows where…","a":["either condition is true","both conditions are true","neither condition is true","only the first condition matters"],"c":1,"w":"AND needs every condition to be true. OR needs at least one."},{"q":"Which query returns the 3 most expensive products?","a":["… ORDER BY price LIMIT 3","… ORDER BY price DESC LIMIT 3","… LIMIT 3 ORDER BY price DESC","… TOP 3 BY price"],"c":1,"w":"DESC puts the biggest first, then LIMIT keeps the first 3. ORDER BY comes before LIMIT."},{"q":"Which LIKE pattern matches names that END with 'a'?","a":["'a%'","'%a'","'%a%'","'_a'"],"c":1,"w":"% means 'anything'. '%a' = anything, then a final 'a'."},{"q":"What does DISTINCT do?","a":["Sorts the rows","Removes duplicate rows","Renames a column","Counts the rows"],"c":1,"w":"DISTINCT keeps each different result only once."},{"q":"Which function counts the number of rows?","a":["SUM(*)","COUNT(*)","TOTAL(*)","MAX(*)"],"c":1,"w":"COUNT(*) counts rows; SUM adds up the values of a column."},{"q":"SELECT category, COUNT(*) FROM products GROUP BY category returns…","a":["one row per product","one row per category","one single row","an error"],"c":1,"w":"GROUP BY makes one group, and one result row, per distinct category."},{"q":"Where can you filter on COUNT(*) > 2?","a":["WHERE","HAVING","ORDER BY","FROM"],"c":1,"w":"WHERE runs before grouping, so it can't see aggregates. HAVING filters the groups."},{"q":"Which condition correctly finds customers with no city?","a":["city = NULL","city IS NULL","city == ''","city = 'NULL'"],"c":1,"w":"NULL is 'unknown', so = never matches it. Use IS NULL."},{"q":"An INNER JOIN keeps…","a":["every row of the left table","only rows that match in both tables","every row of both tables","only the first match"],"c":1,"w":"Rows without a match on the other side are dropped."},{"q":"After customers LEFT JOIN orders, a customer with no orders has o.id equal to…","a":["0","NULL","an empty string","their customer id"],"c":1,"w":"LEFT JOIN keeps the customer and fills the missing order columns with NULL."},{"q":"In WHERE price > (SELECT AVG(price) FROM products), which part runs first?","a":["The outer query","The inner query in parentheses","Both, in random order","Neither, it's invalid"],"c":1,"w":"The subquery computes the average first, then the outer query uses it."},{"q":"Which word closes a CASE expression?","a":["STOP","END","DONE","ELSE"],"c":1,"w":"CASE … WHEN … THEN … ELSE … END."},{"q":"What does UPDATE products SET price = 0 do (no WHERE)?","a":["Nothing","Sets EVERY product's price to 0","Changes only the first product","Gives an error"],"c":1,"w":"Without WHERE, UPDATE and DELETE hit every row. Always double-check!"},{"q":"The revenue of one order line is…","a":["qty + price","qty * price","SUM(price)","COUNT(qty)"],"c":1,"w":"Quantity times unit price. Then SUM it to get totals."},{"q":"ROUND(254.375, 1) returns…","a":["254","254.4","254.3","250"],"c":1,"w":"The second number is how many decimals to keep."},{"q":"COALESCE(NULL, 'Unknown') returns…","a":["NULL","'Unknown'","an error","an empty string"],"c":1,"w":"COALESCE returns the first value that isn't NULL."},{"q":"What's the difference between UNION and UNION ALL?","a":["UNION keeps duplicates","UNION removes duplicates","UNION joins columns side by side","There is none"],"c":1,"w":"UNION removes duplicate rows; UNION ALL keeps them all."},{"q":"In a self join on city, why add a.id \u003c b.id?","a":["To sort the result","To stop a row pairing with itself and avoid listing each pair twice","To make it faster","It's required syntax"],"c":1,"w":"Without it you'd get (Amina, Amina) and both (Amina, Omar) and (Omar, Amina)."},{"q":"SUBSTRING('2026-03-15', 1, 7) returns…","a":["'2026-03'","'2026'","'03-15'","'2026-03-15'"],"c":0,"w":"Start at character 1 and take 7 characters: year and month."},{"q":"A subquery used inside FROM or JOIN is called a…","a":["derived table","view","index","trigger"],"c":0,"w":"It acts like a temporary table that only exists for that query."},{"q":"Best first step when building a big report query?","a":["Write it all at once","Write the JOIN and run it","Start with ORDER BY","Add LIMIT 1"],"c":1,"w":"Build in small steps: JOIN, run, then GROUP BY, then ORDER BY."}];
const QUIZX=[[{"q":"Which keyword chooses the table to read from?","a":["SELECT","FROM","TABLE","INTO"],"c":1,"w":"SELECT picks columns, FROM picks the table."},{"q":"What ends an SQL statement?","a":[".",";",":","!"],"c":1,"w":"A semicolon marks the end of a statement."}],[{"q":"In SELECT name, age FROM customers, which column comes first in the result?","a":["age","name","id","They're random"],"c":1,"w":"Columns come back in the order you list them."},{"q":"What separates columns in a SELECT list?","a":["Spaces","Commas","Semicolons","AND"],"c":1,"w":"Use commas: SELECT name, city, age."}],[{"q":"Which operator means 'not equal'?","a":["=!","\u003c>",">\u003c","=/="],"c":1,"w":"\u003c> (or !=) means not equal."},{"q":"Which is correct for products under 100?","a":["WHERE price \u003c '100'","WHERE price \u003c 100","WHERE \u003c price 100","WHERE price LESS 100"],"c":1,"w":"Numbers don't need quotes."}],[{"q":"city = 'Paris' OR city = 'Berlin' returns customers from…","a":["only Paris","Paris and also Berlin","nowhere","both at once"],"c":1,"w":"OR keeps rows that match at least one condition."},{"q":"How do you safely mix AND with OR?","a":["Write OR first","Use parentheses","Use two WHEREs","You can't"],"c":1,"w":"Parentheses make the order explicit: (a OR b) AND c."}],[{"q":"What is the default ORDER BY direction?","a":["DESC","ASC (smallest first)","Random","By id"],"c":1,"w":"Without ASC or DESC, sorting is ascending."},{"q":"Which clause order is correct?","a":["SELECT … LIMIT … ORDER BY","SELECT … FROM … ORDER BY … LIMIT","ORDER BY … SELECT … FROM","FROM … LIMIT … SELECT"],"c":1,"w":"ORDER BY comes before LIMIT, after FROM and WHERE."}],[{"q":"price BETWEEN 50 AND 200 includes 50 and 200?","a":["No, neither","Yes, both","Only 50","Only 200"],"c":1,"w":"BETWEEN is inclusive on both ends."},{"q":"In LIKE, what does _ mean?","a":["Any number of characters","Exactly one character","A space","Nothing"],"c":1,"w":"_ matches exactly one character; % matches any number."}],[{"q":"What does AS do in SELECT price * 2 AS double_price?","a":["Filters rows","Names the result column","Sorts the result","Doubles the table"],"c":1,"w":"AS gives a column or calculation an alias."},{"q":"SELECT DISTINCT city FROM customers with 2 customers in Paris shows Paris…","a":["twice","once","zero times","three times"],"c":1,"w":"DISTINCT removes duplicates."}],[{"q":"Which returns the average price?","a":["MEAN(price)","AVG(price)","AVERAGE(price)","MID(price)"],"c":1,"w":"AVG() computes the average."},{"q":"With WHERE and an aggregate, which runs first?","a":["The aggregate","The WHERE filter","They run together","It depends on the day"],"c":1,"w":"WHERE filters rows first, then the function runs on what's left."}],[{"q":"Which SELECT is valid with GROUP BY category?","a":["SELECT name, COUNT(*)","SELECT category, COUNT(*)","SELECT price, category","SELECT *, COUNT(*)"],"c":1,"w":"Non-aggregated columns must appear in GROUP BY."},{"q":"GROUP BY customer_id with SUM(qty) gives…","a":["one total for everyone","one total per customer","one row per order","nothing"],"c":1,"w":"One group, and one sum, per customer_id."}],[{"q":"Which comes first in a query?","a":["HAVING","GROUP BY","They can be in any order","ORDER BY"],"c":1,"w":"The order is GROUP BY, then HAVING, then ORDER BY."},{"q":"HAVING filters…","a":["rows before grouping","groups after grouping","tables","columns"],"c":1,"w":"HAVING works on groups, so it can use aggregates."}],[{"q":"Is NULL the same as 0?","a":["Yes","No, NULL means 'no value / unknown'","Only for numbers","Only for text"],"c":1,"w":"NULL isn't 0 and isn't empty text; it's missing."},{"q":"Which finds customers that DO have a city?","a":["city != NULL","city IS NOT NULL","city = TRUE","city \u003c> ''"],"c":1,"w":"Use IS NOT NULL to test for a present value."}],[{"q":"What does ON specify in a JOIN?","a":["The table to sort","How rows match between the tables","Which columns to show","The row limit"],"c":1,"w":"ON is the matching condition, e.g. o.customer_id = c.id."},{"q":"Why use aliases like o and c?","a":["They're required","Shorter names and no confusion between same-named columns","They make it faster","To hide data"],"c":1,"w":"c.name and p.name tell the two 'name' columns apart."}],[{"q":"Which table keeps all its rows in A LEFT JOIN B?","a":["B","A","Both","Neither"],"c":1,"w":"The left (first) table keeps every row."},{"q":"LEFT JOIN … WHERE o.id IS NULL finds…","a":["all orders","customers with no orders","duplicate orders","the newest order"],"c":1,"w":"The unmatched rows get NULL on the right side."}],[{"q":"What does WHERE id IN (SELECT customer_id FROM orders) do?","a":["Deletes orders","Keeps customers who appear in orders","Counts customers","Joins tables"],"c":1,"w":"The subquery returns a list; IN checks membership."},{"q":"A subquery must be written…","a":["in quotes","inside parentheses","after ORDER BY","in a new file"],"c":1,"w":"Wrap subqueries in ( )."}],[{"q":"If no WHEN matches and there's no ELSE, CASE returns…","a":["0","NULL","an error","the first WHEN"],"c":1,"w":"Without ELSE, unmatched rows get NULL."},{"q":"CASE checks its WHEN conditions…","a":["all at once","in order, and stops at the first true one","from last to first","randomly"],"c":1,"w":"The first matching WHEN wins."}],[{"q":"Which statement adds a new row?","a":["UPDATE","INSERT INTO","ADD ROW","CREATE"],"c":1,"w":"INSERT INTO table VALUES (…)."},{"q":"Which deletes only orders with qty > 2?","a":["DELETE orders qty > 2","DELETE FROM orders WHERE qty > 2","REMOVE FROM orders qty > 2","DROP orders WHERE qty > 2"],"c":1,"w":"DELETE FROM … WHERE …"}],[{"q":"To rank customers by spending, after GROUP BY you add…","a":["LIMIT","ORDER BY revenue DESC","HAVING","DISTINCT"],"c":1,"w":"Sort the totals biggest first."},{"q":"Revenue lives in two tables. What do you need?","a":["UNION","A JOIN","CASE","DISTINCT"],"c":1,"w":"Join orders (qty) with products (price)."}],[{"q":"LENGTH('Camera') returns…","a":["5","6","7","'Camera'"],"c":1,"w":"C-a-m-e-r-a is 6 characters."},{"q":"UPPER('paris') returns…","a":["'Paris'","'PARIS'","'paris'","an error"],"c":1,"w":"UPPER turns every letter into a capital."}],[{"q":"COALESCE(NULL, NULL, 5) returns…","a":["NULL","5","0","an error"],"c":1,"w":"It skips NULLs and returns the first real value."},{"q":"Why use COALESCE in a report?","a":["To sort data","To replace missing values with something readable","To join tables","To count rows"],"c":1,"w":"It turns NULL into a fallback like 'Unknown' or 0."}],[{"q":"Both queries in a UNION must have…","a":["the same table","the same number of columns","a WHERE","an ORDER BY"],"c":1,"w":"The column counts (and types) must line up."},{"q":"UNION stacks results…","a":["side by side","on top of each other","in a new table","randomly"],"c":1,"w":"UNION adds the rows of the second query under the first."}],[{"q":"In a self join, the same table gets…","a":["one alias","two different aliases","no alias","a new name forever"],"c":1,"w":"E.g. customers AS a JOIN customers AS b."},{"q":"A self join is great for finding…","a":["deleted rows","pairs that share something","table sizes","column types"],"c":1,"w":"Like two customers in the same city."}],[{"q":"Which finds all orders in March 2026?","a":["order_date = '2026-03'","order_date LIKE '2026-03%'","order_date IN March","MONTH = 3"],"c":1,"w":"With 'YYYY-MM-DD' text, LIKE '2026-03%' matches the whole month."},{"q":"Why do 'YYYY-MM-DD' dates sort correctly as text?","a":["Luck","The biggest unit (year) comes first","SQL converts them","They don't"],"c":1,"w":"Year, then month, then day, so alphabetical order is time order."}],[{"q":"To get the top product per category, step 1 is…","a":["ORDER BY name","Find MAX(price) per category","DELETE duplicates","UNION all rows"],"c":1,"w":"Compute the max per group, then join back for the names."},{"q":"A derived table needs…","a":["no name","an alias, e.g. AS m","a primary key","a CREATE TABLE"],"c":1,"w":"Give it an alias so you can refer to its columns."}],[{"q":"Monthly revenue groups by…","a":["order id","SUBSTRING(order_date, 1, 7)","customer name","price"],"c":1,"w":"Year-month from the date, then SUM(qty * price)."},{"q":"'Best-selling product by units' sorts by…","a":["price","SUM(qty) DESC","name","order_date"],"c":1,"w":"Total quantity, biggest first, LIMIT 1."}]];
const SKILLS=[{"lv":0,"t":"Show \u003cb>every column\u003c/b> of the \u003ccode>orders\u003c/code> table.","s":"SELECT * FROM orders"},{"lv":1,"t":"Show the \u003ccode>name\u003c/code> and \u003ccode>category\u003c/code> of every product.","s":"SELECT name, category FROM products"},{"lv":2,"t":"Show the \u003ccode>name\u003c/code> of customers \u003cb>older than 30\u003c/b>.","s":"SELECT name FROM customers WHERE age > 30"},{"lv":3,"t":"Show the \u003ccode>name\u003c/code> of \u003cb>Audio\u003c/b> products that cost \u003cb>less than 100\u003c/b>.","s":"SELECT name FROM products WHERE category = 'Audio' AND price \u003c 100"},{"lv":4,"t":"Show the \u003ccode>name\u003c/code> and \u003ccode>price\u003c/code> of the \u003cb>2 cheapest\u003c/b> products, cheapest first.","s":"SELECT name, price FROM products ORDER BY price LIMIT 2"},{"lv":5,"t":"Show the \u003ccode>name\u003c/code> of products whose name \u003cb>starts with 'M'\u003c/b> or that cost \u003cb>between 100 and 200\u003c/b>.","s":"SELECT name FROM products WHERE name LIKE 'M%' OR price BETWEEN 100 AND 200"},{"lv":6,"t":"Show each different product \u003ccode>category\u003c/code> \u003cb>only once\u003c/b>.","s":"SELECT DISTINCT category FROM products"},{"lv":7,"t":"How many products cost \u003cb>more than 100\u003c/b>? (one number)","s":"SELECT COUNT(*) FROM products WHERE price > 100"},{"lv":8,"t":"Show each \u003ccode>city\u003c/code> and \u003cb>how many customers\u003c/b> live there (skip missing cities).","s":"SELECT city, COUNT(*) FROM customers WHERE city IS NOT NULL GROUP BY city"},{"lv":9,"t":"Show the \u003ccode>category\u003c/code> of categories whose \u003cb>average price is above 100\u003c/b>.","s":"SELECT category FROM products GROUP BY category HAVING AVG(price) > 100"},{"lv":10,"t":"How many customers have \u003cb>no city\u003c/b>? (one number)","s":"SELECT COUNT(*) FROM customers WHERE city IS NULL"},{"lv":11,"t":"Show each order's \u003ccode>id\u003c/code> and the \u003ccode>name\u003c/code> of the \u003cb>product\u003c/b> it contains.","s":"SELECT o.id, p.name FROM orders AS o JOIN products AS p ON o.product_id = p.id"},{"lv":12,"t":"Show the \u003ccode>id\u003c/code> and \u003ccode>name\u003c/code> of customers who \u003cb>never placed an order\u003c/b>.","s":"SELECT c.id, c.name FROM customers AS c LEFT JOIN orders AS o ON o.customer_id = c.id WHERE o.id IS NULL"},{"lv":13,"t":"Show the \u003ccode>name\u003c/code> and \u003ccode>price\u003c/code> of products \u003cb>more expensive than the Microphone\u003c/b>, using a subquery.","s":"SELECT name, price FROM products WHERE price > (SELECT price FROM products WHERE name = 'Microphone')"},{"lv":14,"t":"Show each customer's \u003ccode>name\u003c/code> and a column \u003ccode>label\u003c/code>: \u003ccode>'senior'\u003c/code> if age is 35 or more, otherwise \u003ccode>'junior'\u003c/code>.","s":"SELECT name, CASE WHEN age >= 35 THEN 'senior' ELSE 'junior' END AS label FROM customers"},{"lv":15,"t":"Change the price of the \u003cb>Speaker\u003c/b> to \u003cb>70\u003c/b>.","s":"UPDATE products SET price = 70 WHERE name = 'Speaker'","c":"SELECT * FROM products"},{"lv":16,"t":"Show each product \u003ccode>name\u003c/code> and its total revenue (qty × price) as \u003ccode>revenue\u003c/code>, highest first (ties by name A–Z).","s":"SELECT p.name, SUM(o.qty * p.price) AS revenue FROM orders AS o JOIN products AS p ON o.product_id = p.id GROUP BY p.name ORDER BY revenue DESC, p.name"},{"lv":17,"t":"Show every product \u003ccode>name\u003c/code> in \u003cb>capital letters\u003c/b> as \u003ccode>big_name\u003c/code>.","s":"SELECT UPPER(name) AS big_name FROM products"},{"lv":18,"t":"Show each customer's \u003ccode>name\u003c/code> and their city as \u003ccode>city\u003c/code>, showing \u003ccode>'No city'\u003c/code> when it's missing.","s":"SELECT name, COALESCE(city,'No city') AS city FROM customers"},{"lv":19,"t":"Make \u003cb>one list\u003c/b> of every customer \u003ccode>city\u003c/code> and every product \u003ccode>category\u003c/code> (no duplicates).","s":"SELECT city FROM customers UNION SELECT category FROM products"},{"lv":20,"t":"Show pairs of customers who live in the \u003cb>same city\u003c/b>: \u003ccode>person1\u003c/code>, \u003ccode>person2\u003c/code> (each pair once).","s":"SELECT a.name AS person1, b.name AS person2 FROM customers AS a JOIN customers AS b ON a.city = b.city AND a.id \u003c b.id"},{"lv":21,"t":"How many orders were placed \u003cb>on or after April 1, 2026\u003c/b>? (one number)","s":"SELECT COUNT(*) FROM orders WHERE order_date >= '2026-04-01'"},{"lv":22,"t":"Show the \u003cb>cheapest\u003c/b> product in each category: \u003ccode>category\u003c/code>, \u003ccode>name\u003c/code>, \u003ccode>price\u003c/code>.","s":"SELECT p.category, p.name, p.price FROM products AS p JOIN (SELECT category, MIN(price) AS low FROM products GROUP BY category) AS m ON p.category = m.category AND p.price = m.low"},{"lv":23,"t":"Show each customer \u003ccode>name\u003c/code> and their total units ordered as \u003ccode>units\u003c/code>, highest first (ties by name A–Z).","s":"SELECT c.name, SUM(o.qty) AS units FROM orders AS o JOIN customers AS c ON o.customer_id = c.id GROUP BY c.name ORDER BY units DESC, c.name"}];
const PMETA=[{"t":"Sales Report","n":3},{"t":"Customer Insights","n":3},{"t":"Product Performance","n":3},{"t":"Executive KPIs","n":3}];let PROJ=[];
const SLUGS=["sql-select","sql-select-columns","sql-where","sql-and-or-not","sql-order-by-limit","sql-in-between-like","sql-distinct-alias","sql-aggregate-functions","sql-group-by","sql-having","sql-null","sql-inner-join","sql-left-join","sql-subqueries","sql-case-when","sql-insert-update-delete","sql-practice-revenue","sql-string-functions","sql-coalesce","sql-union","sql-self-join","sql-dates","sql-top-n-per-group","sql-data-analyst-queries"];
const ENC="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";

const SEED=[
"CREATE TABLE customers (id INT, name VARCHAR(50), city VARCHAR(50), age INT)",
"INSERT INTO customers VALUES (1,'Amina','Casablanca',28),(2,'Lucas','Paris',34),(3,'Sofia','Miami',22),(4,'Omar','Casablanca',41),(5,'Emma','San Francisco',30),(6,'Noah','Berlin',19),(7,'Lina','San Francisco',26),(8,'Yassine',NULL,35)",
"CREATE TABLE products (id INT, name VARCHAR(50), category VARCHAR(50), price INT)",
"INSERT INTO products VALUES (1,'Camera','Electronics',650),(2,'Tripod','Accessories',45),(3,'Microphone','Audio',120),(4,'Headphones','Audio',90),(5,'Drone','Electronics',900),(6,'Memory card','Accessories',25),(7,'Light kit','Accessories',150),(8,'Speaker','Audio',60)",
"CREATE TABLE orders (id INT, customer_id INT, product_id INT, qty INT, order_date VARCHAR(10))",
"INSERT INTO orders VALUES (1,1,1,1,'2026-01-05'),(2,1,6,3,'2026-01-05'),(3,2,3,1,'2026-02-11'),(4,3,4,2,'2026-02-14'),(5,5,5,1,'2026-03-02'),(6,5,2,1,'2026-03-02'),(7,4,8,2,'2026-03-20'),(8,7,7,1,'2026-04-08'),(9,2,6,5,'2026-04-15'),(10,6,4,1,'2026-05-01')"
];
const TABLES=[["customers","id, name, city, age"],["products","id, name, category, price"],["orders","id, customer_id, product_id, qty, order_date"]];
const RANKS=[[0,"Rookie"],[60,"Query Cadet"],[160,"Data Wrangler"],[280,"Join Master"],[400,"SQL Wizard"]];

// LV[i] = {t,k,n,d}  d = full lesson (present when free or unlocked)
const LV=FREE.map(d=>({t:d.t,k:d.k,n:d.q.length,d})).concat(META.map(m=>({t:m.t,k:m.k,n:m.n,d:null})));
const TOTAL=LV.reduce((s,l)=>s+l.n,0);
const qid=(i,k)=>i+"-"+k;
let unlocked=false,owner=false;try{owner=localStorage.getItem("sq_owner")==="2"}catch(e){}
function setOwner(on){owner=on;try{on?localStorage.setItem("sq_owner","2"):localStorage.removeItem("sq_owner")}catch(e){}stats();path()}

let st={done:{},hint:{},tries:{},drafts:{},cur:0};
try{const s=JSON.parse(localStorage.getItem("sqlquest")||"null");if(s)st=Object.assign(st,s)}catch(e){}
const save=()=>{try{localStorage.setItem("sqlquest",JSON.stringify(st))}catch(e){}if(typeof queueSync==="function")queueSync()};
const esc=v=>String(v).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const $=id=>document.getElementById(id);
/* ---------- unlock ---------- */
const b64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
const b64u=s=>{s=s.trim().replace(/-/g,"+").replace(/_/g,"/");while(s.length%4)s+="=";return b64(s)};
async function tryKey(code){
  try{
    const raw=b64u(code);if(raw.length!==32)return false;
    const key=await crypto.subtle.importKey("raw",raw,"AES-GCM",false,["decrypt"]);
    const buf=b64(ENC);
    const pt=await crypto.subtle.decrypt({name:"AES-GCM",iv:buf.slice(0,12)},key,buf.slice(12));
    const arr=JSON.parse(new TextDecoder().decode(pt));
    const data=Array.isArray(arr)?{L:arr,P:[]}:arr;
    data.L.forEach((d,j)=>{LV[FREE_COUNT+j].d=d});PROJ=data.P||[];
    unlocked=true;
    try{localStorage.setItem("sq_code",code.trim())}catch(e){}
    return true;
  }catch(e){return false}
}
const isPaid=i=>i>=FREE_COUNT;
const canSee=i=>!isPaid(i)||unlocked;
const lvlDone=i=>{for(let k=0;k<LV[i].n;k++)if(!st.done[qid(i,k)])return false;return true};
const reachable=i=>i===0||owner||(st.placed!=null&&i<=st.placed)||lvlDone(i-1)||[...Array(LV[i].n)].some((_,k)=>st.done[qid(i,k)]);
/* Paying needs an account first, so the unlock is saved to it and follows the buyer to every device. */
const PB="sq_pending_buy";
const pendingBuy=()=>{try{const t=+localStorage.getItem(PB);return t&&Date.now()-t<864e5}catch(e){return false}};
const setPending=on=>{try{on?localStorage.setItem(PB,String(Date.now())):localStorage.removeItem(PB)}catch(e){}};
/* Purchase record: which account paid, and Stripe's order id. Kept in the browser and in the account. */
const acctId=()=>String((typeof fuser!=="undefined"&&fuser&&fuser.uid)||(me&&me.id)||"").replace(/[^A-Za-z0-9_-]/g,"").slice(0,190);
const getPurchase=()=>{try{return JSON.parse(localStorage.getItem("sq_purchase")||"null")}catch(e){return null}};
function savePurchase(p){if(!p)return;try{localStorage.setItem("sq_purchase",JSON.stringify(p))}catch(e){}}
function recordPayment(order){
  const old=getPurchase();if(old&&old.order===order)return old;
  const p={order:String(order).replace(/[^A-Za-z0-9_-]/g,"").slice(0,120),date:new Date().toISOString(),account:acctId()||null,email:(me&&me.email)||null};
  savePurchase(p);return p;
}
function goPay(){
  setPending(false);
  const u=new URL(CONFIG.PAYMENT_LINK);if(me&&me.email)u.searchParams.set("prefilled_email",me.email);
  const id=acctId();if(id)u.searchParams.set("client_reference_id",id);
  toast("Taking you to secure checkout…");setTimeout(()=>{location.href=u.toString()},400);
}
function buy(){
  if(!CONFIG.PAYMENT_LINK){toast("Payments open very soon. Stay tuned!");return}
  if(unlocked){toast("You already have full access.");return}
  if(me){goPay();return}
  setPending(true);openAuth("signup");
  $("authSub").textContent="Create a free account first (or log in). Your purchase is saved to it, so you keep full access on every device.";
}
let signupSent=false;
$("authDlg").addEventListener("close",()=>{if(!me&&!signupSent)setPending(false);signupSent=false});
function payAfterLogin(){if(me&&pendingBuy()){if(unlocked){setPending(false);return}goPay()}}
/* ---------- SQL engine ---------- */
function fresh(){const db=new alasql.Database();SEED.forEach(s=>db.exec(s));return db}
function run(sql){
  sql=sql.trim();if(!sql)throw new Error("Write a query first.");
  const db=fresh();let r=db.exec(sql);
  let n=1;try{n=alasql.parse(sql).statements.length}catch(e){}
  if(n>1&&Array.isArray(r))r=r[r.length-1];
  return {db,r};
}
function table(rows){
  if(!Array.isArray(rows))return `<p class="meta">Done. ${typeof rows==="number"?rows+" row(s) affected.":""}</p>`;
  if(!rows.length)return `<p class="meta">0 rows returned.</p>`;
  const cols=[...new Set(rows.flatMap(r=>Object.keys(r)))];
  const cell=v=>v==null?`<td class="nul">NULL</td>`:`<td class="${typeof v==="number"?"n":""}">${esc(typeof v==="number"?Math.round(v*1e4)/1e4:v)}</td>`;
  return `<div class="scroll"><table class="res"><thead><tr>${cols.map(c=>`<th>${esc(c)}</th>`).join("")}</tr></thead><tbody>${rows.map(r=>`<tr>${cols.map(c=>cell(r[c])).join("")}</tr>`).join("")}</tbody></table></div><p class="meta">${rows.length} row${rows.length>1?"s":""}</p>`;
}
const norm=rows=>rows.map(o=>JSON.stringify(Object.values(o).map(v=>typeof v==="number"?Math.round(v*1e4)/1e4:(v===undefined?null:v))));
function check(q,sql){
  const exp=run(q.s),got=run(sql);
  let a=exp.r,b=got.r,ordered=/order\s+by/i.test(q.s);
  if(q.c){a=exp.db.exec(q.c);b=got.db.exec(q.c);ordered=false}
  const shown=q.c?b:got.r;
  if(!Array.isArray(b))return {ok:false,msg:"Your query didn't return any rows. This challenge needs a SELECT.",shown};
  const A=norm(a),B=norm(b);
  if(!ordered){A.sort();B.sort()}
  if(JSON.stringify(A)===JSON.stringify(B))return {ok:true,shown};
  const ac=a[0]?Object.keys(a[0]).length:0,bc=b[0]?Object.keys(b[0]).length:0;
  let msg="Not quite. ";
  if(a.length!==b.length)msg+=`Expected ${a.length} row${a.length>1?"s":""}, you got ${b.length}.`;
  else if(ac!==bc)msg+=`Expected ${ac} column${ac>1?"s":""}, you got ${bc}.`;
  else if(ordered&&JSON.stringify([...A].sort())===JSON.stringify([...B].sort()))msg+="Right rows, wrong order. Check your ORDER BY.";
  else msg+="Right size, but some values differ. Check your columns (and their order) and your filter.";
  return {ok:false,msg,shown};
}
/* ---------- UI helpers ---------- */
let AC=null;
function sfx(kind){
  if(!soundOn)return;
  try{AC=AC||new (window.AudioContext||window.webkitAudioContext)();}catch(e){return}
  const seq={click:[[660,.04]],ok:[[523,.07],[784,.1]],bad:[[196,.12],[147,.16]],clear:[[523,.08],[659,.08],[784,.08],[1047,.2]],coin:[[988,.06],[1319,.14]]}[kind]||[];
  let t=AC.currentTime+.01;
  seq.forEach(([f,d])=>{const o=AC.createOscillator(),g=AC.createGain();o.type=kind==="bad"?"sawtooth":"square";o.frequency.value=f;g.gain.setValueAtTime(.06,t);g.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(g);g.connect(AC.destination);o.start(t);o.stop(t+d+.02);t+=d});
}
let combo=0;
function setCombo(n){combo=n;const c=$("combo");if(n>=2){c.hidden=false;c.textContent="Combo x"+n}else c.hidden=true}
function popXP(el,txt){if(matchMedia("(prefers-reduced-motion: reduce)").matches)return;const r=el.getBoundingClientRect(),p=document.createElement("div");p.className="pop-xp";p.textContent=txt;p.style.left=(r.left+r.width/2)+"px";p.style.top=(r.top-6)+"px";document.body.appendChild(p);setTimeout(()=>p.remove(),1000)}
let tt;function toast(m){const t=$("toast");t.textContent=m;t.classList.add("show");clearTimeout(tt);tt=setTimeout(()=>t.classList.remove("show"),2200)}
function confetti(){
  if(matchMedia("(prefers-reduced-motion: reduce)").matches)return;
  const c=document.createElement("div");c.className="confetti";
  const cs=getComputedStyle(document.documentElement),col=["--p1","--p2","--p3","--ok"].map(v=>cs.getPropertyValue(v).trim()||"#fff").concat("#fff");
  for(let i=0;i<40;i++){const s=document.createElement("i");s.style.left=Math.random()*100+"vw";s.style.background=col[i%col.length];s.style.setProperty("--x",(Math.random()*160-80)+"px");s.style.setProperty("--r",(Math.random()*720-360)+"deg");s.style.animationDelay=Math.random()*.25+"s";c.appendChild(s)}
  document.body.appendChild(c);setTimeout(()=>c.remove(),1900);
}
const grow=t=>{t.style.height="auto";t.style.height=t.scrollHeight+4+"px"};
/* ---------- interactive helpers ---------- */
const KW=[["SELECT","*","FROM"],[","],["WHERE","=",">","<","''"],["AND","OR","NOT"],["ORDER BY","DESC","LIMIT"],["IN ()","BETWEEN","LIKE '%'"],["DISTINCT","AS"],["COUNT(*)","SUM()","AVG()","MIN()","MAX()"],["GROUP BY"],["HAVING"],["IS NULL","IS NOT NULL"],["JOIN","ON"],["LEFT JOIN"],["(SELECT )"],["CASE WHEN","THEN","ELSE","END"],["INSERT INTO","VALUES ()","UPDATE","SET","DELETE FROM"],[],["UPPER()","LENGTH()","ROUND()"],["COALESCE()"],["UNION"],[],["SUBSTRING()"],[],[]];
function chipsHTML(i,id){
  const tabs=TABLES.map(t=>`<button type="button" class="tb" data-ins="${t[0]}" data-id="${id}">${t[0]}</button>`).join("");
  const now=new Set(KW[i]||[]),all=[];KW.slice(0,i+1).forEach(a=>a.forEach(k=>{if(!all.includes(k))all.push(k)}));
  const kws=[...all.filter(k=>now.has(k)),...all.filter(k=>!now.has(k))].map(k=>`<button type="button" class="${now.has(k)?"new":""}" data-ins="${esc(k)}" data-id="${id}">${esc(k)}</button>`).join("");
  return `<div class="chips" aria-label="Tap to insert"><span class="lbl">Tap:</span>${tabs}${kws}</div>`;
}
function insertAt(ta,txt){
  const s0=ta.selectionStart,s1=ta.selectionEnd,v=ta.value,before=v.slice(0,s0);
  const pad=before&&!/[\s(,]$/.test(before)&&!/^[,)]/.test(txt)?" ":"";
  let ins=pad+txt,caret;
  const par=txt.indexOf("()"),q=txt.indexOf("''"),pct=txt.indexOf("'%'");
  if(txt==="(SELECT )")caret=pad.length+8;
  else if(par>=0)caret=pad.length+par+1;
  else if(pct>=0)caret=pad.length+pct+1;
  else if(q>=0)caret=pad.length+q+1;
  else{ins+=" ";caret=ins.length}
  ta.value=before+ins+v.slice(s1);ta.focus();ta.selectionStart=ta.selectionEnd=s0+caret;
  ta.dispatchEvent(new Event("input",{bubbles:true}));
}
let hiT;
function showTable(t,glow){
  document.querySelectorAll(".dbtabs [role=tab]").forEach(b=>b.setAttribute("aria-selected",b.dataset.t===t));
  document.querySelectorAll(".dbpane").forEach(p=>{p.hidden=p.dataset.t!==t;if(glow&&p.dataset.t===t){p.classList.remove("hit");void p.offsetWidth;p.classList.add("hit")}});
}
function hiTables(sql){
  clearTimeout(hiT);hiT=setTimeout(()=>{
    let best=null,pos=-1;TABLES.forEach(([t])=>{const m=[...sql.matchAll(new RegExp("\\b"+t+"\\b","gi"))];if(m.length){const p=m[m.length-1].index;if(p>pos){pos=p;best=t}}});
    const cur=document.querySelector('.dbtabs [aria-selected="true"]');
    if(best&&(!cur||cur.dataset.t!==best))showTable(best,true);
  },350);
}
function quizOrder(i,n){return [...Array(n).keys()].sort((a,b)=>((a*5+i*3)%7)-((b*5+i*3)%7))}
function quizHTML(i,Q){
  st.quiz=st.quiz||{};const done=st.quiz[i];
  return `<div class="quiz" id="quiz"><div class="qh"><b>${ic("bolt")}Pop quiz</b><span>${done==="ok"?"+5 XP earned":done?"Answered":"+5 XP if right first try"}</span></div><p>${esc(Q.q)}</p><div class="qopts">${quizOrder(i,Q.a.length).map(k=>`<button type="button" data-k="${k}"${done?" disabled":""} class="${done&&k===Q.c?"right":""}">${esc(Q.a[k])}</button>`).join("")}</div><div class="qwhy" id="qwhy">${done?esc(Q.w):""}</div></div>`;
}
function bindQuiz(i,Q){
  $("quiz").querySelectorAll("[data-k]").forEach(b=>b.onclick=()=>{
    st.quiz=st.quiz||{};const k=+b.dataset.k,first=!st.quiz[i];
    if(k===Q.c){
      b.classList.add("right");$("quiz").querySelectorAll("[data-k]").forEach(x=>x.disabled=true);
      if(first){st.quiz[i]="ok";popXP(b,"+5 XP");toast("Quiz right! +5 XP");sfx("coin")}else{st.quiz[i]=st.quiz[i]||"tried";sfx("ok")}
      $("qwhy").textContent=Q.w;$("quiz").querySelector(".qh span").textContent=st.quiz[i]==="ok"?"+5 XP earned":"Answered";save();stats();
    }else{
      b.classList.add("wrong");b.disabled=true;if(first)st.quiz[i]="tried";save();sfx("bad");
      $("quiz").classList.remove("shake");void $("quiz").offsetWidth;$("quiz").classList.add("shake");$("qwhy").textContent="Not quite, try another answer.";
    }
  });
}
/* ---------- final projects + certificate ---------- */
const PROJ_ICONS=["chart","users","box","target"];
const finReachable=()=>owner||(unlocked&&lvlDone(LV.length-1));
const projDone=pi=>!!PROJ[pi]&&PROJ[pi].tasks.every((_,k)=>st.done[`p${pi}-${k}`]);
const levelsDone=()=>LV.filter((_,i)=>lvlDone(i)).length;
const projTasksDone=()=>PROJ.reduce((n,p,pi)=>n+p.tasks.filter((_,k)=>st.done[`p${pi}-${k}`]).length,0);
const projTasksTotal=()=>PROJ.reduce((n,p)=>n+p.tasks.length,0)||PMETA.reduce((n,p)=>n+p.n,0);
const finalDone=()=>PROJ.length>0&&levelsDone()===LV.length&&PROJ.every((_,pi)=>projDone(pi));
function stageOpen(n){const k=n-LV.length;if(k<0)return true;if(owner)return true;if(!finReachable())return false;if(k===0)return true;if(k<4)return projDone(k-1);return finalDone()}
function xpTotal(){let xp=0;for(const id in st.done)if(st.done[id])xp+=id[0]==="p"?(st.hint[id]?20:25):(st.hint[id]?10:15);for(const k in (st.quiz||{}))if(st.quiz[k]==="ok")xp+=5;return xp}
const XPMAX=()=>TOTAL*15+QUIZ.length*5+projTasksTotal()*25;
function certTier(xp){const r=xp/XPMAX();return r>=.85?["SQL Expert","with Distinction"]:r>=.6?["SQL Analyst","with Merit"]:["SQL Practitioner",""]}
function nameBox(id){return `<div class="cert-row"><input id="${id}" maxlength="40" placeholder="Your full name, as on your CV" value="${esc(certName())}" aria-label="Your name"></div>`}
function renderProjDownloads(pi){
  const box=$("projDl");if(!box)return;
  box.innerHTML=`<div class="cert-box"><h3>${ic("folder")}Portfolio piece: ${esc(PROJ[pi].t)}</h3>
  <p class="cert-note" style="margin:0 0 10px">A one-page report of your work (the brief, your SQL and your results), plus the .sql file. Add it to your CV, LinkedIn "Projects" or a GitHub portfolio.</p>
  ${nameBox("repName")}
  <img class="cert-img" id="repImg" alt="Project report preview">
  <div class="cert-row"><button class="btn-sun" id="repPng">Download report (PNG)</button><button class="btn-dark" id="repSql">Download SQL file</button></div></div>`;
  const draw=()=>{st.certName=$("repName").value.trim();save();const url=drawReport(pi,st.certName||"SQL Quest learner");$("repImg").src=url;
    $("repPng").onclick=()=>dl(url,`SQL-Project-${pi+1}-${PROJ[pi].t.replace(/\W+/g,"-")}.png`);
    $("repSql").onclick=()=>dl(URL.createObjectURL(new Blob([sqlFile(pi,st.certName||"SQL Quest learner")],{type:"text/plain"})),`sql-project-${pi+1}-${PROJ[pi].t.toLowerCase().replace(/\W+/g,"-")}.sql`)};
  $("repName").onchange=draw;$("repName").onkeydown=e=>{if(e.key==="Enter")draw()};
  fontsReady().then(draw);
}
function fontsReady(){if(!document.fonts)return Promise.resolve();return Promise.all(['700 30px "Pixelify Sans"','700 60px "Pixelify Sans"','500 30px Manrope','700 30px Manrope','600 24px "JetBrains Mono"','400 24px "JetBrains Mono"'].map(f=>document.fonts.load(f).catch(()=>{}))).then(()=>document.fonts.ready).catch(()=>{})}
function dl(href,name){const a=document.createElement("a");a.href=href;a.download=name;document.body.appendChild(a);a.click();a.remove();sfx("coin")}
const plain=h=>{const d=document.createElement("div");d.innerHTML=h;return d.textContent.replace(/\s+/g," ").trim()};
function solOf(pi,k){const id=`p${pi}-${k}`;return ((st.sols||{})[id]||st.drafts[id]||PROJ[pi].tasks[k].s).trim().replace(/;+$/,"")}
function sqlFile(pi,name){
  const p=PROJ[pi],date=(st.pdate||{})[pi]||new Date().toISOString().slice(0,10);
  return `-- ${p.t} (SQL Quest final project ${pi+1})\n-- Author: ${name}\n-- Completed: ${date}\n-- Brief: ${p.brief}\n-- Database: customers(id, name, city, age), products(id, name, category, price), orders(id, customer_id, product_id, qty, order_date)\n\n`+
    p.tasks.map((q,k)=>`-- Task ${k+1}: ${plain(q.t)}\n${solOf(pi,k)};\n`).join("\n");
}
function wrapText(g,text,maxW){const words=text.split(" "),lines=[];let line="";for(const w of words){const t=line?line+" "+w:w;if(g.measureText(t).width>maxW&&line){lines.push(line);line=w}else line=t}if(line)lines.push(line);return lines}
function drawReport(pi,name){
  const p=PROJ[pi],W=1600,pad=90,c=document.createElement("canvas"),g=c.getContext("2d");
  const date=(st.pdate||{})[pi]||new Date().toISOString().slice(0,10),navy="#0d0a1c",blue="#6d3df5",ink="#1d2433",soft="#5b6476",line="#dfe3ea";
  // measure pass
  const items=p.tasks.map((q,k)=>{const sql=solOf(pi,k);let rows=[];try{const r=run(sql).r;rows=Array.isArray(r)?r:[]}catch(e){}return {q:plain(q.t),sql,rows}});
  g.font="600 24px 'JetBrains Mono', monospace";
  const sqlLines=it=>{const out=[];it.sql.split("\n").forEach(l=>{let s=l;while(g.measureText(s).width>W-pad*2-60){let n=s.length;while(n>10&&g.measureText(s.slice(0,n)).width>W-pad*2-60)n--;const cut=s.lastIndexOf(" ",n)>20?s.lastIndexOf(" ",n):n;out.push(s.slice(0,cut));s="  "+s.slice(cut).trim()}out.push(s)});return out};
  let H=420;items.forEach(it=>{g.font="600 30px Manrope, Arial, sans-serif";it.ql=wrapText(g,it.q,W-pad*2);g.font="600 24px 'JetBrains Mono', monospace";it.sl=sqlLines(it);it.show=it.rows.slice(0,5);H+=60+it.ql.length*40+30+it.sl.length*34+40+(it.show.length?(it.show.length+1)*40+30:50)+40});H+=110;
  c.width=W;c.height=H;
  g.fillStyle="#fff";g.fillRect(0,0,W,H);
  g.fillStyle=navy;g.fillRect(0,0,W,150);g.fillStyle=blue;g.fillRect(0,150,W,6);
  g.fillStyle="#c9d1dc";g.font="700 26px Manrope, Arial, sans-serif";g.textBaseline="alphabetic";g.fillText("SQL QUEST · DATA ANALYSIS PROJECT",pad,64);
  g.fillStyle="#fff";g.font="700 50px Manrope, Arial, sans-serif";g.fillText(`${p.t}`,pad,122);
  g.fillStyle=ink;g.font="600 28px Manrope, Arial, sans-serif";g.fillText(name,pad,222);
  g.fillStyle=soft;g.font="400 24px Manrope, Arial, sans-serif";g.fillText(`Completed ${new Date(date+"T12:00:00").toLocaleDateString("en-US",{year:"numeric",month:"long",day:"numeric"})} · Tools: SQL (SELECT, JOIN, GROUP BY, subqueries)`,pad,258);
  g.font="400 26px Manrope, Arial, sans-serif";g.fillStyle=ink;let y=320;wrapText(g,"Brief: "+p.brief,W-pad*2).forEach(l=>{g.fillText(l,pad,y);y+=38});y+=20;
  items.forEach((it,k)=>{
    g.fillStyle=line;g.fillRect(pad,y,W-pad*2,2);y+=50;
    g.fillStyle=blue;g.font="700 22px Manrope, Arial, sans-serif";g.fillText(`TASK ${k+1}`,pad,y);y+=8;
    g.fillStyle=ink;g.font="600 30px Manrope, Arial, sans-serif";it.ql.forEach(l=>{y+=40;g.fillText(l,pad,y)});y+=24;
    const bh=it.sl.length*34+24;g.fillStyle="#0f172a";g.fillRect(pad,y,W-pad*2,bh);g.fillStyle=blue;g.fillRect(pad,y,6,bh);
    g.fillStyle="#e2e8f0";g.font="600 24px 'JetBrains Mono', monospace";it.sl.forEach((l,j)=>g.fillText(l,pad+30,y+40+j*34));y+=bh+34;
    if(it.show.length){const cols=Object.keys(it.show[0]),cw=(W-pad*2)/cols.length;
      g.fillStyle="#eef1f6";g.fillRect(pad,y-28,W-pad*2,40);g.fillStyle=ink;g.font="600 22px 'JetBrains Mono', monospace";cols.forEach((cname,j)=>g.fillText(cname.slice(0,28),pad+14+j*cw,y));
      g.font="400 22px 'JetBrains Mono', monospace";it.show.forEach((r,ri)=>{y+=40;cols.forEach((cname,j)=>{let v=r[cname];v=v==null?"NULL":typeof v==="number"?String(Math.round(v*100)/100):String(v);g.fillStyle=ink;g.fillText(v.slice(0,30),pad+14+j*cw,y)});g.fillStyle=line;g.fillRect(pad,y+12,W-pad*2,1)});
      y+=30;if(it.rows.length>5){g.fillStyle=soft;g.font="400 20px Manrope, Arial, sans-serif";g.fillText(`… ${it.rows.length-5} more rows`,pad,y+6)}y+=20;
    }else{g.fillStyle=soft;g.font="italic 400 22px Manrope, Arial, sans-serif";g.fillText("(no rows)",pad,y);y+=30}
  });
  g.fillStyle=navy;g.fillRect(0,H-70,W,70);g.fillStyle="#c9d1dc";g.font="400 22px Manrope, Arial, sans-serif";g.fillText(`Sample e-commerce database · Built with SQL on ${location.host||"SQL Quest"}`,pad,H-28);
  return c.toDataURL("image/png");
}
function certName(){return (st.certName||(me&&me.user_metadata&&me.user_metadata.full_name)||"").trim()}
function certId(name,date,xp){let h=2166136261;for(const c of name+"|"+date+"|"+xp){h^=c.charCodeAt(0);h=Math.imul(h,16777619)>>>0}return "SQ-"+date.slice(0,4)+"-"+h.toString(36).toUpperCase().padStart(7,"0").slice(0,7)}
function renderCert(){
  const box=$("certBox");if(!box)return;
  const done=finalDone();
  if(!done&&!owner){box.innerHTML="";return}
  if(done&&!st.certDate){st.certDate=new Date().toISOString().slice(0,10);save()}
  const date=st.certDate||new Date().toISOString().slice(0,10);
  box.innerHTML=`<div class="cert-box"><h3>${ic("cap")}${done?"Your certificate":"Certificate preview (owner mode)"}</h3>
  <div class="cert-row"><input id="certName" maxlength="40" placeholder="Your full name, as on your CV" value="${esc(certName())}" aria-label="Name on certificate"><button class="btn-main" id="certMake">Update</button></div>
  <img class="cert-img" id="certImg" alt="SQL Quest certificate">
  <div class="cert-row"><button class="btn-sun" id="certPng">Download PNG</button><a class="btn-li" id="certLi" target="_blank" rel="noopener">Add to LinkedIn</a></div>
  <p class="cert-note">Tip: on LinkedIn, the certificate goes under <b>Licenses &amp; certifications</b>. On your CV, list it under <b>Certifications</b> with the certificate ID.</p></div>`;
  const draw=()=>{
    const name=$("certName").value.trim()||"Your Name";st.certName=$("certName").value.trim();save();
    const xp=xpTotal(),[tier,hon]=certTier(xp),id=certId(name,date,xp);
    const url=drawCert({name,xp,tier,hon,date,id});$("certImg").src=url;
    $("certPng").onclick=()=>{const a=document.createElement("a");a.href=url;a.download=`SQL-Quest-Certificate-${name.replace(/[^\w]+/g,"-")}.png`;document.body.appendChild(a);a.click();a.remove();sfx("coin")};
    const d=new Date(date+"T12:00:00");
    $("certLi").href="https://www.linkedin.com/profile/add?"+new URLSearchParams({startTask:"CERTIFICATION_NAME",name:`SQL Quest: ${tier}`,organizationName:"SQL Quest",issueYear:d.getFullYear(),issueMonth:d.getMonth()+1,certId:id,certUrl:location.origin+"/"}).toString();
  };
  $("certMake").onclick=draw;$("certName").onkeydown=e=>{if(e.key==="Enter")draw()};
  fontsReady().then(draw);
}
function drawCert(o){
  const W=2000,H=1414,c=document.createElement("canvas");c.width=W;c.height=H;const g=c.getContext("2d");
  const navy="#0d0a1c",blue="#6d3df5",gold="#b8912f",gold2="#d9b85c",ink="#1d2433",soft="#5b6476",PX="'Pixelify Sans', 'Courier New', monospace",SK="Manrope, Arial, sans-serif";
  const fit=(txt,font,size,maxW)=>{let f=size;g.font=font.replace("$",f);while(g.measureText(txt).width>maxW&&f>12){f-=1;g.font=font.replace("$",f)}};
  const grd=g.createLinearGradient(0,0,W,H);grd.addColorStop(0,"#fbf8f1");grd.addColorStop(1,"#f1ebdc");g.fillStyle=grd;g.fillRect(0,0,W,H);
  // faint pixel grid (arcade touch)
  g.fillStyle="rgba(11,20,38,.035)";for(let x=0;x<W;x+=24)g.fillRect(x,0,1,H);for(let y=0;y<H;y+=24)g.fillRect(0,y,W,1);
  // frame
  g.strokeStyle=navy;g.lineWidth=28;g.strokeRect(14,14,W-28,H-28);
  g.strokeStyle=gold;g.lineWidth=4;g.strokeRect(60,60,W-120,H-120);g.lineWidth=1.5;g.strokeRect(74,74,W-148,H-148);
  // stepped pixel corners
  const corner=(x,y,sx,sy)=>{g.fillStyle=gold;[[0,0,5],[1,0,3],[0,1,3],[2,0,1],[0,2,1]].forEach(([a,b,n])=>{for(let k=0;k<n;k++)g.fillRect(x+sx*(a+k)*14,y+sy*b*14,12,12)});g.fillStyle=blue;g.fillRect(x+sx*14*1.5,y+sy*14*1.5,12,12)};
  corner(92,92,1,1);corner(W-104,92,-1,1);corner(92,H-104,1,-1);corner(W-104,H-104,-1,-1);
  // logo + brand (pixel)
  g.fillStyle=gold;g.fillRect(W/2-46+8,110+8,92,92);g.fillStyle=navy;g.fillRect(W/2-46,110,92,92);
  g.fillStyle=gold2;g.font=`700 39px ${PX}`;g.textAlign="center";g.textBaseline="middle";g.fillText("SQ",W/2,158);
  g.textBaseline="alphabetic";g.fillStyle=navy;g.font=`700 39px ${PX}`;g.fillText("SQL QUEST",W/2,262);
  g.fillStyle=gold;g.font=`700 24px ${PX}`;g.fillText("QUEST COMPLETE",W/2,306);
  g.fillStyle=ink;fit("Certif\u200cicate of Completion",`700 $px ${PX}`,78,W-420);g.fillText("Certif\u200cicate of Completion",W/2,412);
  for(let k=-6;k<=6;k++){g.fillStyle=k%2?gold2:gold;g.fillRect(W/2+k*24-8,440,16,6)}
  g.fillStyle=soft;g.font=`500 32px ${SK}`;g.fillText("This certifies that",W/2,528);
  let fs=116;g.font=`italic 400 ${fs}px Georgia, 'Times New Roman', serif`;while(g.measureText(o.name).width>W-420&&fs>60){fs-=4;g.font=`italic 400 ${fs}px Georgia, 'Times New Roman', serif`}
  g.fillStyle=navy;g.fillText(o.name,W/2,664);g.fillStyle=gold;g.fillRect(W/2-420,694,840,2);
  g.fillStyle=ink;const l1="has successfully completed the SQL Quest program: 24 interactive stages",l2="and 4 real-world data analysis projects, earning the level of";
  fit(l1,`500 $px ${SK}`,30,W-340);const lf=g.font;g.fillText(l1,W/2,770);g.font=lf;g.fillText(l2,W/2,818);
  // tier: pixel font with hard gold shadow
  g.font=`700 66px ${PX}`;g.fillStyle=gold2;g.fillText(o.tier.toUpperCase(),W/2+4,924);g.fillStyle=navy;g.fillText(o.tier.toUpperCase(),W/2,920);
  if(o.hon){g.fillStyle=gold;g.font=`500 28px ${SK}`;g.fillText(o.hon.toUpperCase(),W/2,976)}
  // 28-block progress bar: 24 levels + 4 projects, all cleared
  const bw=22,gap=6,tot=28,bx=W/2-(tot*(bw+gap)-gap)/2;for(let k=0;k<tot;k++){g.fillStyle=k<24?blue:gold;g.fillRect(bx+k*(bw+gap),1006,bw,14)}
  g.fillStyle=soft;const sk="SELECT · FILTERING · SORTING · AGGREGATION · GROUP BY & HAVING · JOINS · SUBQUERIES · CASE · DATES · REPORTING";
  fit(sk,`500 $px ${SK}`,22,W-300);g.fillText(sk,W/2,1068);
  // footer
  const fy=1218;
  g.fillStyle=ink;g.font=`700 32px ${SK}`;const d=new Date(o.date+"T12:00:00");
  g.fillText(d.toLocaleDateString("en-US",{year:"numeric",month:"long",day:"numeric"}),480,fy);g.fillStyle=gold;g.fillRect(300,fy+22,360,2);g.fillStyle=soft;g.font=`700 20px ${PX}`;g.fillText("DATE ISSUED",480,fy+62);
  g.fillStyle=ink;g.font=`700 32px ${SK}`;g.fillText(o.id,W-480,fy);g.fillStyle=gold;g.fillRect(W-660,fy+22,360,2);g.fillStyle=soft;g.font=`700 20px ${PX}`;g.fillText("CERTIFICATE ID",W-480,fy+62);
  // pixel seal
  const sx=W/2,sy=1194,R=92,P=12;
  for(let y=-R-P;y<=R+P;y+=P)for(let x=-R-P;x<=R+P;x+=P){const dd=Math.hypot(x,y);if(dd<=R+P&&dd>R-4){g.fillStyle=((x+y)/P)%2?gold:gold2;g.fillRect(sx+x-P/2,sy+y-P/2,P-1,P-1)}else if(dd<=R-4){g.fillStyle=navy;g.fillRect(sx+x-P/2,sy+y-P/2,P,P)}}
  g.fillStyle=gold2;g.font=`700 33px ${PX}`;g.fillText(o.xp.toLocaleString("en-US"),sx,sy+4);g.font=`700 17px ${PX}`;g.fillText("XP EARNED",sx,sy+34);
  g.fillStyle=soft;g.font=`500 20px ${SK}`;g.fillText(location.host||"SQL Quest",W/2,H-82);
  return c.toDataURL("image/png");
}
/* ---------- quiz mode ---------- */
const QM={n:10,t:15};let qs=null,qTimer=null;
const qBest=()=>{try{return +localStorage.getItem("sq_quizbest")||0}catch(e){return 0}};
const showBest=()=>{const b=qBest();$("qmBestSide").textContent=b?"High score: "+b+" pts":""};
function qmStart(){$("qm").classList.remove("placing");
  let top=0;LV.forEach((_,i)=>{if(canSee(i)&&reachable(i))top=i});
  const all=[];for(let i=0;i<=top;i++){if(QUIZ[i])all.push({...QUIZ[i],i});(QUIZX[i]||[]).forEach(q=>all.push({...q,i}))}
  const pool=all.sort(()=>Math.random()-.5).slice(0,QM.n);
  toast(top?`Quiz on stages 1–${top+1}`:"Quiz on stage 1");
  qs={pool,k:0,score:0,streak:0,best:0,right:0};$("qm").hidden=false;document.body.style.overflow="hidden";sfx("clear");qmAsk();
}
function qmClose(){clearInterval(qTimer);$("qm").classList.remove("placing");$("qm").hidden=true;document.body.style.overflow="";showBest()}
function qmAsk(){
  const q=qs.pool[qs.k];clearInterval(qTimer);
  $("qmCount").textContent=`Q ${qs.k+1}/${qs.pool.length}`;$("qmScore").textContent=qs.score+" pts";$("qmStreak").textContent=qs.streak>=2?"Streak x"+qs.streak:"";
  const order=[...q.a.keys()].sort(()=>Math.random()-.5);
  $("qmBody").innerHTML=`<p class="qm-from">Stage ${q.i+1} · ${esc(LV[q.i].t)}</p><p class="qm-q">${esc(q.q)}</p><div class="qopts">${order.map(k=>`<button type="button" data-k="${k}">${esc(q.a[k])}</button>`).join("")}</div><div class="qm-fb" id="qmFb"></div>`;
  const start=Date.now(),bar=$("qmTime");bar.style.transform="scaleX(1)";
  qTimer=setInterval(()=>{const left=1-(Date.now()-start)/(QM.t*1000);bar.style.transform=`scaleX(${Math.max(0,left)})`;if(left<=0)qmAnswer(-1,start)},100);
  $("qmBody").querySelectorAll("[data-k]").forEach(b=>b.onclick=()=>qmAnswer(+b.dataset.k,start,b));
}
function qmAnswer(k,start,btn){
  clearInterval(qTimer);const q=qs.pool[qs.k],btns=$("qmBody").querySelectorAll("[data-k]");
  btns.forEach(b=>{b.disabled=true;if(+b.dataset.k===q.c)b.classList.add("right")});
  if(k===q.c){
    const secs=Math.max(0,QM.t-(Date.now()-start)/1000);qs.streak++;qs.right++;qs.best=Math.max(qs.best,qs.streak);
    const mult=Math.min(3,1+(qs.streak-1)*.5),pts=Math.round((100+secs*10)*mult);qs.score+=pts;
    $("qmFb").innerHTML=`<b style="color:var(--ok)">+${pts}${mult>1?" · x"+mult:""}</b> ${esc(q.w)}`;if(btn)popXP(btn,"+"+pts);sfx(qs.streak>=3?"coin":"ok");
  }else{
    qs.streak=0;if(btn)btn.classList.add("wrong");
    $("qmFb").innerHTML=`<b style="color:var(--bad)">${k<0?"Time's up!":"Miss!"}</b> ${esc(q.w)}`;sfx("bad");
  }
  $("qmScore").textContent=qs.score+" pts";$("qmStreak").textContent=qs.streak>=2?"Streak x"+qs.streak:"";
  setTimeout(()=>{qs.k++;qs.k<qs.pool.length?qmAsk():qmEnd()},k===q.c?1300:2400);
}
function qmEnd(){
  const prev=qBest(),hi=qs.score>prev;if(hi)try{localStorage.setItem("sq_quizbest",qs.score)}catch(e){}
  $("qmTime").style.transform="scaleX(0)";
  $("qmBody").innerHTML=`<div class="qm-end"><h3>${hi?"New high score!":"Game over"}</h3><div class="qm-big">${qs.score}</div><div class="qm-from">points${hi||!prev?"":" · best "+prev}</div>
  <div class="qm-stats"><div><b>${qs.right}/${qs.pool.length}</b>correct</div><div><b>x${qs.best}</b>best streak</div><div><b>${Math.round(qs.right/qs.pool.length*100)}%</b>accuracy</div></div>
  <div class="row" style="justify-content:center;display:flex;gap:10px;flex-wrap:wrap"><button class="btn-line" id="qmDone">Back to stages</button><button class="btn-main" id="qmAgain">Play again</button></div></div>`;
  $("qmAgain").onclick=qmStart;$("qmDone").onclick=qmClose;
  if(hi){confetti();sfx("clear")}
}
$("qmOpen").onclick=qmStart;$("qmClose").onclick=qmClose;
document.addEventListener("click",e=>{if(e.target.closest("[data-qm]"))qmStart()});
document.addEventListener("keydown",e=>{if(e.key==="Escape"&&!$("qm").hidden)qmClose();if(!$("qm").hidden&&/^[1-4]$/.test(e.key)){const b=$("qmBody").querySelectorAll("[data-k]")[+e.key-1];if(b&&!b.disabled)b.click()}});
showBest();
/* ---------- placement test ("Find my level") ---------- */
let pl=null;
const BANDS=[[0,6,"Beginner"],[7,16,"Intermediate"],[17,23,"Advanced"]];
const band=i=>BANDS.find(b=>i>=b[0]&&i<=b[1])[2];
function plQs(i){return [QUIZ[i],...(QUIZX[i]||[])].filter(Boolean)}
function plStart(){
  $("setPop").hidden=true;
  pl={lo:0,hi:LV.length-1,step:0,max:10,used:{},mid:null,need:0,got:0,known:[],answers:0,checks:0,sqlRes:[],tasks:0,phase:'mcq'};
  $("qm").classList.add("placing");$("qm").hidden=false;document.body.style.overflow="hidden";$("qmStreak").textContent="";$("qmScore").textContent="Level test";
  sfx("click");plNext();
}
function plPick(i){const qs=plQs(i);pl.used[i]=pl.used[i]||0;const q=qs[pl.used[i]%qs.length];pl.used[i]++;return q}
function plNext(){
  if(pl.lo>pl.hi||pl.step>=pl.max)return plEnd();
  if(pl.need===0){pl.mid=(pl.lo+pl.hi)>>1;pl.need=2;pl.got=0}
  const q=plPick(pl.mid),order=[...q.a.keys()].sort(()=>Math.random()-.5);pl.q=q;
  $("qmCount").textContent=`Part 1 · Q${pl.step+1}`;
  $("qmTime").style.transform=`scaleX(${(pl.step)/pl.max})`;
  $("qmBody").innerHTML=`<p class="qm-from">${band(pl.mid)} · ${esc(LV[pl.mid].t)}</p><p class="qm-q">${esc(q.q)}</p><div class="qopts">${order.map(k=>`<button type="button" data-k="${k}">${esc(q.a[k])}</button>`).join("")}<button type="button" class="idk" data-k="-1">I don't know yet</button></div><div class="qm-fb" id="qmFb"></div>`;
  $("qmBody").querySelectorAll("[data-k]").forEach(b=>b.onclick=()=>plAnswer(+b.dataset.k,b));
}
function plAnswer(k,btn){
  const q=pl.q,ok=k===q.c;pl.step++;pl.answers++;
  $("qmBody").querySelectorAll("[data-k]").forEach(b=>{b.disabled=true;if(+b.dataset.k===q.c)b.classList.add("right")});
  if(!ok&&k>=0)btn.classList.add("wrong");
  sfx(ok?"ok":"click");
  if(ok){pl.got++;pl.need--}else pl.need=-1;
  setTimeout(()=>{
    if(pl.need===-1){pl.hi=pl.mid-1;pl.need=0}            // missed: the starting level is at or below mid
    else if(pl.need===0){pl.known.push(pl.mid);pl.lo=pl.mid+1} // both right: they know this level, go higher
    plNext();
  },ok?450:700);
}
/* exactness: (1) re-check the level just below the estimate with an unused question; (2) prove it with real SQL */
function plConfirm(){
  pl.phase="confirm";
  if(pl.lo<=0||pl.checks>=2)return plPractical();
  const i=pl.lo-1;pl.cmid=i;pl.checks=(pl.checks||0)+1;
  const q=plPick(i);pl.q=q;const order=[...q.a.keys()].sort(()=>Math.random()-.5);
  $("qmCount").textContent=`Check ${pl.checks}`;
  $("qmBody").innerHTML=`<p class="qm-from">Part 1 · Double-check · ${esc(LV[i].t)}</p><p class="qm-q">${esc(q.q)}</p><div class="qopts">${order.map(k=>`<button type="button" data-k="${k}">${esc(q.a[k])}</button>`).join("")}<button type="button" class="idk" data-k="-1">I don't know yet</button></div>`;
  $("qmBody").querySelectorAll("[data-k]").forEach(b=>b.onclick=()=>{
    const k=+b.dataset.k,ok=k===q.c;pl.answers++;
    $("qmBody").querySelectorAll("[data-k]").forEach(x=>{x.disabled=true;if(+x.dataset.k===q.c)x.classList.add("right")});if(!ok&&k>=0)b.classList.add("wrong");sfx(ok?"ok":"click");
    setTimeout(()=>{if(ok)plPractical();else{pl.lo=i;plConfirm()}},ok?450:700);
  });
}
function plPractical(){
  // Part 2: prove the estimate with real SQL. One task per level (SKILLS, sorted by level).
  if(pl.phase!=="sql"){pl.phase="sql";pl.tasks=0;
    const est=pl.lo,b=SKILLS.map(t=>t.lv<est).lastIndexOf(true);
    pl.mode=b>=0?"verify":"up";pl.vIdx=b;pl.uIdx=SKILLS.findIndex(t=>t.lv>=est);pl.ups=0}
  if(pl.tasks>=7)return plFinish();
  let idx=-1;
  if(pl.mode==="verify")idx=pl.vIdx;
  else if(pl.mode==="up"){if(pl.uIdx<0||pl.ups>=3)return plFinish();idx=pl.uIdx}
  else if(pl.mode==="bs"){if(pl.bLo>pl.bHi){pl.lo=Math.min(pl.lo,SKILLS[pl.firstFail].lv);return plFinish()}idx=(pl.bLo+pl.bHi)>>1}
  if(idx<0)return plFinish();
  plTask({t:SKILLS[idx],idx});
}
function plStep(idx,ok){
  const t=SKILLS[idx];
  if(pl.mode==="verify"){
    if(ok){pl.mode="up";pl.uIdx=idx+1<SKILLS.length?idx+1:-1}
    else{pl.mode="bs";pl.bLo=0;pl.bHi=idx-1;pl.firstFail=idx;pl.lo=Math.min(pl.lo,t.lv)}
  }else if(pl.mode==="up"){
    if(ok){pl.lo=Math.max(pl.lo,t.lv+1);pl.ups++;pl.uIdx=idx+1<SKILLS.length?idx+1:-1}
    else{pl.lo=Math.min(Math.max(pl.lo,0),t.lv);pl.uIdx=-1}
  }else{ // binary search between known-good and first failure
    if(ok)pl.bLo=idx+1;else{pl.bHi=idx-1;pl.firstFail=idx}
  }
}
function plTask(job){
  pl.tasks++;const t=job.t;let tries=0;
  try{run(t.s)}catch(e){plStep(job.idx,true);return plPractical()}   // engine can't run this task: treat as passed, never penalise
  $("qmCount").textContent=`Query ${pl.tasks}`;
  $("qmTime").style.transform=`scaleX(${Math.min(1,.7+pl.tasks*.1)})`;
  $("qmBody").innerHTML=`<p class="qm-from">Part 2 · Write a real query · ${esc(LV[t.lv].t)}</p><p class="qm-q">${t.t}</p>
  <p class="pl-schema"><b>customers</b>(id, name, city, age) · <b>products</b>(id, name, category, price) · <b>orders</b>(id, customer_id, product_id, qty, order_date)</p>
  <textarea class="playground" id="plSql" spellcheck="false" autocapitalize="off" autocomplete="off" placeholder="Write your SQL here…" aria-label="Your SQL"></textarea>
  <div class="bar"><button class="btn-main" id="plCheck">Check</button><button class="btn-dark" id="plRun">Run</button><button class="btn-line" id="plSkip">I can't do this yet</button></div>
  <div class="qm-fb" id="plFb"></div><div class="out" id="plOut"></div>`;
  const ta=$("plSql");ta.focus();ta.oninput=()=>grow(ta);
  ta.onkeydown=e=>{if(e.key==="Enter"&&(e.ctrlKey||e.metaKey)){e.preventDefault();$("plCheck").click()}};
  const done=ok=>{pl.sqlRes.push({lv:t.lv,ok});plStep(job.idx,ok);setTimeout(plPractical,ok?700:400)};
  $("plRun").onclick=()=>{try{$("plOut").innerHTML=table(run(ta.value).r)}catch(e){$("plOut").innerHTML=`<div class="err">${esc(e.message)}</div>`}};
  $("plSkip").onclick=()=>{sfx("click");done(false)};
  $("plCheck").onclick=()=>{
    let r;try{r=check({s:t.s,c:t.c},ta.value)}catch(e){r={ok:false,msg:"SQL error: "+e.message}}
    if(r.ok){$("plFb").innerHTML=`<b style="color:var(--ok)">Correct!</b>`;sfx("ok");$("plCheck").disabled=true;return done(true)}
    tries++;sfx("bad");
    if(tries>=2){$("plFb").innerHTML=`<b style="color:var(--bad)">Not quite.</b> Moving on.`;return done(false)}
    $("plFb").innerHTML=`<b style="color:var(--bad)">${esc(r.msg)}</b> One more try.`;
  };
}
function plFinish(){plEnd()}
function plEnd(){
  if(pl.phase!=="sql"&&pl.phase!=="done"&&pl.phase!=="confirm"){return plConfirm()}
  if(pl.phase==="confirm"){return}
  pl.phase="done";
  const rec=Math.min(Math.max(pl.lo,0),LV.length-1),locked=isPaid(rec)&&!unlocked;
  $("qmTime").style.transform="scaleX(1)";
  const meter=LV.map((_,i)=>`<i class="${i===rec?"s":i<rec?"k":""}" title="Stage ${i+1}"></i>`).join("");
  $("qmBody").innerHTML=`<div class="pl-result"><h3>Your starting stage</h3>
  <div class="pl-level">Stage ${rec+1}</div><div class="pl-name">${esc(LV[rec].t)}</div><span class="pl-band">${band(rec)}</span>
  <div class="pl-meter" aria-hidden="true">${meter}</div>
  <p class="pl-proof">Based on ${pl.answers} answers${pl.sqlRes.length?` and ${pl.sqlRes.filter(x=>x.ok).length}/${pl.sqlRes.length} real queries solved`:""}.</p>
  <p class="pl-note">${rec===0?"Start from the beginning. You'll fly through the first stages!":`You already know the basics up to stage ${rec}. Earlier stages stay open, so you can go back any time.`}${locked?` Stage ${rec+1} is part of the full quest.`:""}</p>
  <div class="row" style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap">
  <button class="btn-line" id="plAgain">Retake test</button>
  ${locked?`<button class="btn-dark" id="plFree">Start at stage ${FREE_COUNT} (free)</button><button class="btn-sun" data-buy>Unlock stage ${rec+1} · ${CONFIG.PRICE}</button>`:`<button class="btn-main" id="plGo">Start stage ${rec+1}</button>`}
  </div></div>`;
  sfx("clear");confetti();
  const go=n=>{st.placed=Math.max(st.placed||0,n);st.cur=n;save();$("placeBanner").hidden=true;qmClose();show("stage");toast(`Starting at stage ${n+1}`)};
  $("plAgain").onclick=plStart;
  if($("plGo"))$("plGo").onclick=()=>go(rec);
  if($("plFree"))$("plFree").onclick=()=>go(FREE_COUNT-1);
}
document.addEventListener("click",e=>{if(e.target.closest("[data-place]"))plStart()});
$("placeX").onclick=()=>{$("placeBanner").hidden=true;try{localStorage.setItem("sq_placeX","1")}catch(e){}};
{let dismissed=false;try{dismissed=!!localStorage.getItem("sq_placeX")}catch(e){}
 $("placeBanner").hidden=dismissed||st.placed!=null||Object.keys(st.done).length>0;}
/* ---------- Firebase accounts + Firestore storage (used when CONFIG.FIREBASE is set) ---------- */
const FB=!!(CONFIG.FIREBASE&&CONFIG.FIREBASE.apiKey),FBV="13.4.0";let fa=null,fdb=null,fuser=null,fbJustLogged=false;
const loadJS=src=>new Promise((res,rej)=>{const s=document.createElement("script");s.src=src;s.onload=res;s.onerror=rej;document.head.appendChild(s)});
async function fbInit(){
  try{for(const m of ["app","auth","firestore"])await loadJS(`https://www.gstatic.com/firebasejs/${FBV}/firebase-${m}-compat.js`)}catch(e){console.warn("Firebase could not load");return}
  firebase.initializeApp(CONFIG.FIREBASE);fa=firebase.auth();fdb=firebase.firestore();
  fa.onAuthStateChanged(async u=>{
    fuser=u;if(!u){me=null;renderAuth();if(retPaid){openAuth("login");$("authSub").textContent="Log in with the account you paid with to get your full access."}return}
    me={email:u.email,user_metadata:{full_name:u.displayName||(me&&me.user_metadata&&me.user_metadata.full_name)||""}};
    try{const snap=await fdb.collection("users").doc(u.uid).get(),d=snap.exists?snap.data():{};
      merge(d.sq);if(d.certName&&!st.certName)st.certName=d.certName;if(!unlocked&&d.code)await tryKey(d.code);if(d.purchase&&!getPurchase())savePurchase(d.purchase);
    }catch(e){console.warn("load",e)}
    try{localStorage.setItem("sqlquest",JSON.stringify(st))}catch(e){}
    renderAuth();render();syncNow();checkPaid();
    if(fbJustLogged){fbJustLogged=false;toast("Logged in · progress synced")}
  });
}
const fbErr=e=>{const c=(e&&e.code)||"";return /wrong-password|invalid-credential|user-not-found|invalid-login/.test(c)?"Wrong email or password.":/email-already-in-use/.test(c)?"An account with this email already exists. Try logging in.":/weak-password/.test(c)?"Password must be at least 6 characters.":/invalid-email/.test(c)?"Enter a valid email.":/popup-closed|cancelled-popup/.test(c)?"The Google window was closed before signing in.":/popup-blocked/.test(c)?"Your browser blocked the Google window. Allow pop-ups and try again.":/unauthorized-domain/.test(c)?"This website isn't authorised in Firebase yet.":/network/.test(c)?"Can't reach the server. Check your connection.":/too-many-requests/.test(c)?"Too many attempts. Wait a minute and try again.":((e&&e.message)||"Something went wrong.")};
$("gBtn").onclick=async()=>{if(!fa)return amsg("Accounts are still loading, try again in a second.");try{fbJustLogged=true;await fa.signInWithPopup(new firebase.auth.GoogleAuthProvider());$("authDlg").close()}catch(e){fbJustLogged=false;amsg(fbErr(e))}};

/* ---------- accounts (Netlify Identity) ---------- */
const ID="/.netlify/identity";
let auth=null,me=null,syncT=null,authMode="login";
try{auth=JSON.parse(localStorage.getItem("sq_auth")||"null")}catch(e){}
const saveAuth=()=>{try{auth?localStorage.setItem("sq_auth",JSON.stringify(auth)):localStorage.removeItem("sq_auth")}catch(e){}};
const setTokens=t=>{auth={a:t.access_token,r:t.refresh_token,x:Date.now()+((t.expires_in||3600)-60)*1000};saveAuth()};
async function api(path,opt){
  let r;try{r=await fetch(ID+path,opt||{})}catch(e){throw new Error("Can't reach the server. Check your connection.")}
  let j={};try{j=await r.json()}catch(e){}
  if(!r.ok){
    const m=(j.error_description||j.msg||j.error||"").toString();
    if(r.status===404)throw new Error("Accounts aren't switched on for this site yet.");
    if(/confirm/i.test(m))throw new Error("Please confirm your email first. Check your inbox.");
    if(/invalid|no user|credentials/i.test(m))throw new Error("Wrong email or password.");
    if(/already/i.test(m))throw new Error("An account with this email already exists. Try logging in.");
    throw new Error(m||"Something went wrong ("+r.status+").");
  }
  return j;
}
const form=o=>Object.entries(o).map(([k,v])=>k+"="+encodeURIComponent(v)).join("&");
const tokenReq=body=>api("/token",{method:"POST",headers:{"Content-Type":"application/x-www-form-urlencoded"},body:form(body)});
async function access(){
  if(!auth)return null;
  if(Date.now()>auth.x){try{setTokens(await tokenReq({grant_type:"refresh_token",refresh_token:auth.r}))}catch(e){auth=null;me=null;saveAuth();renderAuth();return null}}
  return auth.a;
}
async function userReq(method,body){
  const t=await access();if(!t)throw new Error("You're logged out.");
  return api("/user",{method,headers:{Authorization:"Bearer "+t,"Content-Type":"application/json"},body:body?JSON.stringify(body):undefined});
}
function merge(cloud){
  if(!cloud)return;
  if(cloud.quiz){st.quiz=st.quiz||{};for(const k in cloud.quiz)if(cloud.quiz[k]==="ok"||!st.quiz[k])st.quiz[k]=cloud.quiz[k]}
  if(cloud.sols)st.sols=Object.assign({},cloud.sols,st.sols||{});if(cloud.pdate)st.pdate=Object.assign({},cloud.pdate,st.pdate||{});
  const cd=cloud.done||{},ch=cloud.hint||{};if(cloud.placed!=null&&(st.placed==null||cloud.placed>st.placed))st.placed=cloud.placed;
  for(const id in cd){if(!cd[id])continue;
    if(!st.done[id]){st.done[id]=true;st.hint[id]=!!ch[id]}
    else if(!ch[id])st.hint[id]=false;}
}
async function afterLogin(quiet){
  try{me=await userReq("GET")}catch(e){auth=null;me=null;saveAuth();renderAuth();return}
  const md=me.user_metadata||{};
  merge(md.sq);
  if(!unlocked&&md.code)await tryKey(md.code);
  if(md.purchase&&!getPurchase())savePurchase(md.purchase);
  try{localStorage.setItem("sqlquest",JSON.stringify(st))}catch(e){}
  renderAuth();render();
  syncNow();
  if(!quiet)toast("Logged in · progress synced");
}
function cloudData(){let code=null;try{code=localStorage.getItem("sq_code")}catch(e){}const d={sq:{done:st.done,hint:st.hint,placed:st.placed??null,quiz:st.quiz||{},sols:st.sols||{},pdate:st.pdate||{}},certName:st.certName||""};if(code&&unlocked)d.code=code;const p=getPurchase();if(p){if(!p.account&&acctId()){p.account=acctId();p.email=me&&me.email||p.email;savePurchase(p)}d.purchase=p}return d}
async function syncNow(){if(FB){if(!fuser||!fdb)return;try{await fdb.collection("users").doc(fuser.uid).set({...cloudData(),name:fuser.displayName||(me&&me.user_metadata.full_name)||"",email:fuser.email||"",updated:firebase.firestore.FieldValue.serverTimestamp()},{merge:true});$("acSync")&&($("acSync").textContent="Progress saved to your account")}catch(e){console.warn("sync",e)}return}if(!me)return;try{await userReq("PUT",{data:cloudData()});$("acSync")&&($("acSync").textContent="Progress saved to your account")}catch(e){}}
function queueSync(){if(!me)return;clearTimeout(syncT);syncT=setTimeout(syncNow,1500)}
const firstName=()=>{const n=(me&&me.user_metadata&&me.user_metadata.full_name)||"";return n.trim().split(/\s+/)[0]||(me?me.email.split("@")[0]:"")};
function renderAuth(){
  const b=$("authBox");
  if(me){const n=firstName();b.innerHTML=`<button class="me-btn" id="meBtn" aria-label="Your account"><i>${esc(n.charAt(0).toUpperCase()||"?")}</i>${esc(n)}</button>`;$("meBtn").onclick=openAccount}
  else{b.innerHTML=`<div class="auth-btns"><button class="btn-ghost-w" data-auth="login">Log in</button><button class="btn-w" data-auth="signup">Sign up</button></div>`}
  const nd=$("nudge");if(nd)nd.hidden=!!me;
  if(me&&typeof boot_done!=="undefined"&&boot_done)payAfterLogin();
}
function setMode(m){
  authMode=m;
  document.querySelectorAll("#authDlg [data-tab]").forEach(t=>t.classList.toggle("on",t.dataset.tab===m));
  const L=m==="login",S=m==="signup",F=m==="forgot";
  $("authTitle").textContent=L?"Welcome back":S?"Create your free account":"Reset your password";
  $("authSub").textContent=L?"Log in to sync your progress on every device.":S?"Save your XP and progress, and pick up on any device.":"We'll email you a link to choose a new password.";
  $("nameFld").hidden=!S;$("passFld").hidden=F;$("forgotBtn").hidden=!L;$("gBtn").hidden=$("gOr").hidden=!FB||F;
  $("aPass").autocomplete=S?"new-password":"current-password";
  $("aGo").textContent=L?"Log in":S?"Create account":"Send reset link";
  $("aMsg").className="amsg";$("aMsg").textContent="";
}
function openAuth(m){$("authMain").hidden=false;$("authAcct").hidden=true;setMode(m);$("authDlg").showModal();setTimeout(()=>(m==="signup"?$("aName"):$("aEmail")).focus(),50)}
function openAccount(){$("authMain").hidden=true;$("authAcct").hidden=false;$("acName").textContent=(me.user_metadata&&me.user_metadata.full_name)||firstName();$("acEmail").textContent=me.email;const pp=getPurchase();$("acPaid").hidden=!(pp&&unlocked);if(pp)$("acPaid").textContent="Full quest · paid "+new Date(pp.date).toLocaleDateString()+(pp.order?" · order "+pp.order.slice(-10):"");$("authDlg").showModal()}
const amsg=(t,ok)=>{const m=$("aMsg");m.className="amsg "+(ok?"ok":"no");m.textContent=t};
$("authForm").addEventListener("submit",async e=>{
  e.preventDefault();if(!$("authAcct").hidden)return;
  const email=$("aEmail").value.trim(),pw=$("aPass").value,name=$("aName").value.trim(),go=$("aGo");
  if(!/^\S+@\S+\.\S+$/.test(email))return amsg("Enter a valid email.");
  if(authMode!=="forgot"&&pw.length<6)return amsg("Password must be at least 6 characters.");
  go.disabled=true;go.style.opacity=.6;
  if(FB){
    try{
      if(!fa)throw {message:"Accounts are still loading, try again in a second."};
      if(authMode==="login"){fbJustLogged=true;await fa.signInWithEmailAndPassword(email,pw);$("authDlg").close();$("aPass").value=""}
      else if(authMode==="signup"){const cr=await fa.createUserWithEmailAndPassword(email,pw);if(name)await cr.user.updateProfile({displayName:name});try{await cr.user.sendEmailVerification()}catch(_){}
        me={email:cr.user.email,user_metadata:{full_name:name}};renderAuth();syncNow();$("authDlg").close();$("aPass").value="";toast("Welcome, "+(firstName()||"player")+"!")}
      else{await fa.sendPasswordResetEmail(email);amsg("If that email has an account, a reset link is on its way.",true)}
    }catch(err){fbJustLogged=false;amsg(fbErr(err))}
    go.disabled=false;go.style.opacity="";return;
  }
  try{
    if(authMode==="login"){setTokens(await tokenReq({grant_type:"password",username:email,password:pw}));$("authDlg").close();$("aPass").value="";await afterLogin()}
    else if(authMode==="signup"){
      const u=await api("/signup",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({email,password:pw,data:{full_name:name}})});
      if(u.confirmed_at){setTokens(await tokenReq({grant_type:"password",username:email,password:pw}));$("authDlg").close();$("aPass").value="";await afterLogin(true);toast("Welcome, "+firstName()+"!")}
      else{signupSent=true;amsg("Almost done! We sent a confirmation link to "+email+". Click it to activate your account"+(pendingBuy()?", then you'll go straight to checkout.":"."),true);$("aPass").value=""}
    }else{await api("/recover",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({email})});amsg("If that email has an account, a reset link is on its way.",true)}
  }catch(err){amsg(err.message)}
  go.disabled=false;go.style.opacity="";
});
document.querySelectorAll("#authDlg [data-tab]").forEach(t=>t.onclick=()=>setMode(t.dataset.tab));
$("forgotBtn").onclick=()=>setMode("forgot");
document.querySelectorAll("[data-close]").forEach(b=>b.onclick=()=>b.closest("dialog").close());
$("logoutBtn").onclick=async()=>{if(FB){try{await fa.signOut()}catch(e){}me=null;$("authDlg").close();renderAuth();toast("Logged out");return}const t=auth&&auth.a;if(t)fetch(ID+"/logout",{method:"POST",headers:{Authorization:"Bearer "+t}}).catch(()=>{});auth=null;me=null;saveAuth();$("authDlg").close();renderAuth();toast("Logged out")};
$("newPassForm").addEventListener("submit",async e=>{
  e.preventDefault();const pw=$("npPass").value,m=$("npMsg");
  if(pw.length<6){m.className="amsg no";m.textContent="Password must be at least 6 characters.";return}
  try{await userReq("PUT",{password:pw});$("newPassDlg").close();toast("Password updated");await afterLogin(true)}catch(err){m.className="amsg no";m.textContent=err.message}
});
async function handleHash(){
  const h=new URLSearchParams(location.hash.replace(/^#\/?/,""));
  const ct=h.get("confirmation_token"),rt=h.get("recovery_token"),er=h.get("error_description");
  if(!ct&&!rt&&!er)return;
  history.replaceState(null,"",location.pathname+location.search);
  if(er){toast(er.replace(/\+/g," "));return}
  try{
    const t=await api("/verify",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({token:ct||rt,type:ct?"signup":"recovery"})});
    setTokens(t);
    if(ct){await afterLogin(true);toast("Email confirmed. Welcome, "+firstName()+"!")}
    else{me=await userReq("GET");renderAuth();$("npMsg").className="amsg";$("npMsg").textContent="";$("newPassDlg").showModal()}
  }catch(err){toast(err.message)}
}
/* ---------- ads ---------- */
function ads(){
  const preview=/[?&]ads=preview/.test(location.search);
  const slots=document.querySelectorAll(".ad");
  if(CONFIG.ADSENSE_CLIENT&&!window.SQ_CONSENT&&!window.SQ_GOOGLE_CMP){document.addEventListener("sq-consent",ads,{once:true});return}  // no ad script until the visitor chooses
  if(CONFIG.ADSENSE_CLIENT){
    const s=document.createElement("script");s.async=true;s.crossOrigin="anonymous";
    s.src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client="+CONFIG.ADSENSE_CLIENT;document.head.appendChild(s);
    slots.forEach(el=>{const id=CONFIG.AD_SLOTS[el.dataset.slot];if(!id)return;
      el.classList.add("on");el.innerHTML=`<span class="lbl">Advertisement</span><ins class="adsbygoogle" style="display:block" data-ad-client="${CONFIG.ADSENSE_CLIENT}" data-ad-slot="${id}" data-ad-format="auto" data-full-width-responsive="true"></ins>`;
      try{(window.adsbygoogle=window.adsbygoogle||[]).push({})}catch(e){}});
  }else if(preview){
    slots.forEach(el=>{el.classList.add("on","preview");el.innerHTML=`<span class="lbl">Advertisement</span><div class="box">Ad space · ${el.dataset.slot}</div>`});
  }
}

/* SQL Quest UI: attract screen, stage select, stage play. Game logic lives in engine.js (same scope). */
let soundOn=true;try{soundOn=localStorage.getItem("sq_sound")!=="off"}catch(e){}
let view=document.documentElement.dataset.view||"attract",tab=0,curIds=[];
const WORLDS=[
  {id:1,from:0,to:6,name:"Boot Camp",tag:"Beginner",desc:"SELECT, filters and sorting.",art:"w1"},
  {id:2,from:7,to:16,name:"Data District",tag:"Intermediate",desc:"GROUP BY, JOINs and subqueries.",art:"w2"},
  {id:3,from:17,to:23,name:"Analyst Tower",tag:"Advanced",desc:"UNION, dates and analyst reports.",art:"w3"}];
const pad2=n=>String(n).padStart(2,"0");
const nice=t=>String(t).replace(/^Advanced · /,"");
const worldOf=i=>WORLDS.find(w=>i>=w.from&&i<=w.to)||WORLDS[2];
function stars(i){if(!lvlDone(i))return 0;let h=0;for(let k=0;k<LV[i].n;k++)if(st.hint[qid(i,k)])h++;return h===0?3:h<=LV[i].n/2?2:1}
function pstars(pi){if(!projDone(pi))return 0;let h=0;PROJ[pi].tasks.forEach((_,k)=>{if(st.hint[`p${pi}-${k}`])h++});return h===0?3:h<=1?2:1}
const starsHTML=n=>`<span class="stars" role="img" aria-label="${n} of 3 stars">${[0,1,2].map(k=>ic("star",k<n?"on":"")).join("")}</span>`;
const solved=()=>{let d=0;for(const id in st.done)if(st.done[id]&&id[0]!=="p")d++;return d};
const coin=s=>`<img src="assets/img/coin.png" alt="" width="${s}" height="${s}">`;

/* ---------- HUD ---------- */
function stats(){
  const d=solved();
  $("xp").textContent=xpTotal()+" XP";$("cnt").textContent=d+"/"+TOTAL;$("ring").style.setProperty("--p",Math.round(d/TOTAL*100));
  $("probadge").innerHTML=unlocked?`<span class="pro-pill">${ic("star","on")}${owner?"Owner mode":"Full access"}</span>`:`<button type="button" class="btn btn-gold btn-sm" data-buy>${ic("unlock")}<span><span class="ul-t">Unlock all · </span>${CONFIG.PRICE}</span></button>`;
  $("ownerRow").hidden=!owner;
}

/* ---------- stage select ---------- */
function nextUp(){
  for(let i=0;i<LV.length;i++)if(!lvlDone(i))return i;
  for(let p=0;p<4;p++)if(!projDone(p))return LV.length+p;
  return LV.length+4;
}
const stageName=n=>n<LV.length?"Stage "+(n+1):n<LV.length+4?"Project "+(n-LV.length+1):"Certificate";
function path(){
  const xp=xpTotal(),ri=RANKS.reduce((a,r,k)=>xp>=r[0]?k:a,0),nx=RANKS[ri+1],base=RANKS[ri][0];
  const pct=nx?Math.min(100,Math.round((xp-base)/(nx[0]-base)*100)):100,d=solved(),up=nextUp(),F=LV.length;
  const totalStars=LV.reduce((s,_,i)=>s+stars(i),0),best=qBest(),started=d>0||st.placed!=null,name=me?firstName():"Player one";
  const tile=(n,cls,no,s,t,k,label)=>`<button type="button" class="tile ${cls}" data-i="${n}" aria-label="${esc(label)}"><span class="tile-no">${no}</span><span class="tile-s">${s}</span><span class="tile-t">${esc(t)}</span><span class="tile-k">${esc(k)}</span></button>`;
  const head=(art,kick,title,desc,n)=>`<header class="world-h"><img src="assets/img/${art}.png" alt="" loading="lazy"><div><span>${kick}</span><h2>${title}</h2><p>${desc}</p></div>${n?`<div class="world-n">${n}</div>`:""}</header>`;
  let h=`<section class="player"><img src="assets/img/rank-${ri+1}.png" alt="" width="104" height="104">
    <div><p class="kick">Rank ${ri+1} of ${RANKS.length} · ${esc(name)}</p><h1>${esc(RANKS[ri][1])}</h1>
    <div class="xpbar" role="img" aria-label="${pct}% of the way to the next rank"><i style="width:${Math.max(pct,3)}%"></i></div>
    <div class="pstats"><span><b>${xp}</b>XP${nx?` · ${nx[0]-xp} to ${esc(nx[1])}`:" · top rank"}</span><span><b>${d}/${TOTAL}</b>solved</span><span><b>${totalStars}/${F*3}</b>stars</span>${best?`<span><b>${best}</b>quiz best</span>`:""}</div></div>
    <div class="player-cta"><button type="button" class="btn btn-go" data-go="${up}">${ic("play")}${started?"Continue":"Start"} · ${stageName(up)}</button><button type="button" class="btn btn-ghost" data-qm>${ic("bolt")}Quiz arcade</button></div></section>`;
  WORLDS.forEach(w=>{
    let dn=0;for(let i=w.from;i<=w.to;i++)if(lvlDone(i))dn++;
    h+=`<section class="world">${head(w.art,`World ${w.id} · ${w.tag}`,w.name,w.desc,`${dn}<small>/ ${w.to-w.from+1}</small>`)}<div class="tiles">`;
    for(let i=w.from;i<=w.to;i++){
      const l=LV[i],paid=isPaid(i)&&!unlocked,dnn=lvlDone(i),open=reachable(i),cur=i===up;
      const cls=paid?"paid":dnn?"done":cur?"cur open":open?"open":"shut";
      const s=paid?ic("lock")+"Pro":dnn?starsHTML(stars(i)):cur?"Play":open?"":ic("lock");
      h+=tile(i,cls,pad2(i+1),s,nice(l.t),nice(l.k),`Stage ${i+1}: ${l.t}${paid?" (locked)":""}`);
    }
    h+=`</div></section>`;
  });
  let pd=0;for(let p=0;p<4;p++)if(PROJ.length&&projDone(p))pd++;
  h+=`<section class="world">${head("boss","Boss rush · Portfolio","Final projects","Four real business briefs. Download each one as a report.",`${pd}<small>/ 4</small>`)}<div class="tiles">`;
  for(let pi=0;pi<4;pi++){
    const n=F+pi,ok=stageOpen(n),dn=PROJ.length&&projDone(pi),lockedPaid=!unlocked&&!owner;
    const cls=dn?"done":ok?(n===up?"cur open":"open"):lockedPaid?"paid":"shut";
    const s=dn?starsHTML(pstars(pi)):ok?(n===up?"Play":""):lockedPaid?ic("lock")+"Pro":ic("lock");
    h+=tile(n,"boss "+cls,"B"+(pi+1),s,PMETA[pi]?PMETA[pi].t:"Project "+(pi+1),`${PMETA[pi]?PMETA[pi].n:3} tasks · 25 XP each`,`Final project ${pi+1}`);
  }
  const C=F+4,okC=stageOpen(C),dC=finalDone();
  h+=`</div></section><section class="world">${head("fin","Finale","Your certificate","Your name and your level, ready for your CV and LinkedIn.","")}<div class="tiles">`+
    tile(C,"boss "+(dC?"done":okC?"open":!unlocked&&!owner?"paid":"shut"),ic("cap"),dC?ic("check"):okC?"":ic("lock"),"Certificate","Clear all 24 stages and 4 projects","Certificate")+`</div></section>`;
  $("path").innerHTML=h;
}

/* ---------- stage screen ---------- */
function stageHead(kick,title,sn){
  $("stageHead").innerHTML=`<button type="button" class="back" data-nav="hub" aria-label="Back to stage select">${ic("left")}<span>Stages</span></button><div class="sh-t"><p class="kick">${esc(kick)}</p><h1>${esc(title)}</h1></div>${sn==null?"":`<div class="sh-stars">${starsHTML(sn)}</div>`}`;
}
const solBtn=id=>`<button type="button" class="btn btn-ghost" data-a="sol" data-id="${id}">Show answer</button>`;
function roundHTML(id,k,q,chipLv,word,xp){
  const ok=st.done[id];
  return `<section class="pane round${ok?" solved":""}" id="ex-${id}" hidden>
    <div class="round-h"><span class="round-no">${word} ${k+1} of ${curIds.length}</span><span class="round-xp">${coin(16)}${xp} XP</span></div>
    <div class="q"><span class="num">${ok?ic("check"):k+1}</span><div class="task">${q.t}</div></div>
    <div class="term"><div class="term-bar"><i></i><i></i><i></i>query.sql</div><textarea spellcheck="false" autocapitalize="off" autocomplete="off" data-id="${id}" aria-label="Your SQL for ${word.toLowerCase()} ${k+1}" placeholder="Write your SQL here…">${esc(st.drafts[id]||"")}</textarea></div>${chipsHTML(chipLv,id)}
    <div class="bar-act"><button type="button" class="btn btn-go" data-a="check" data-id="${id}">${ic("check")}Check</button><button type="button" class="btn btn-alt" data-a="run" data-id="${id}">${ic("play")}Run</button><button type="button" class="btn btn-ghost" data-a="hint" data-id="${id}">${ic("bulb")}Hint</button>${(st.tries[id]||0)>=2&&!ok?solBtn(id):""}<span class="kbd"><kbd>Ctrl</kbd> + <kbd>Enter</kbd> to check</span></div>
    <div class="fbs"></div><div class="out"></div></section>`;
}
function roundsNav(word){
  $("rounds").innerHTML=`<button type="button" data-rt="0">${ic("book")}<span>Briefing</span></button>`+curIds.map((_,k)=>`<button type="button" data-rt="${k+1}" aria-label="${word} ${k+1}"><b></b><span>${word} ${k+1}</span></button>`).join("")+`<button type="button" class="deck-btn" id="deckBtn">${ic("db")}<span>Data</span></button>`;
  progress();
}
function progress(){
  $("rounds").querySelectorAll("[data-rt]").forEach(b=>{const n=+b.dataset.rt;if(!n)return;const ok=!!st.done[curIds[n-1]];b.classList.toggle("done",ok);b.firstElementChild.innerHTML=ok?ic("check"):n});
}
const firstOpen=()=>{const k=curIds.findIndex(id=>!st.done[id]);return k<0?0:k+1};
function setTab(n,user){
  tab=n;$("lesson").hidden=n!==0;
  [...$("exs").children].forEach((s,k)=>{s.hidden=k+1!==n});
  $("rounds").querySelectorAll("[data-rt]").forEach(b=>b.setAttribute("aria-selected",+b.dataset.rt===n));
  const s=$("exs").children[n-1];
  if(s){const ta=s.querySelector("textarea");grow(ta);hiTables(ta.value);if(user&&matchMedia("(min-width:981px)").matches)ta.focus({preventScroll:true})}
  else if($("demoEd"))grow($("demoEd"));
}
function startBtn(word){const n=firstOpen();return `<div class="brief-go"><button type="button" class="btn btn-go" data-rt-go="${n||1}">${n?`${n>1?"Continue":"Start"} ${word} ${n}`:`Review ${word} 1`}${ic("right")}</button></div>`}
function openStage(){
  const any=curIds.some(id=>st.done[id]||st.drafts[id]);
  setTab(any?firstOpen():0);
}
function render(){
  stats();
  if(view==="hub"){path();return}
  if(view!=="stage")return;
  $("stage").classList.remove("is-solo");$("clear").innerHTML="";$("deck").classList.remove("open");$("lesson").hidden=false;
  if(st.cur>=LV.length){if(stageOpen(st.cur)||(!unlocked&&!owner))return renderStage(st.cur);st.cur=LV.length-1}
  const i=st.cur,l=LV[i],w=worldOf(i),kick=`Stage ${pad2(i+1)} · World ${w.id} · ${w.name}`;
  if(!canSee(i))return paywall(kick,nice(l.t),`<a class="guide-link" href="learn/${SLUGS[i]}.html">${ic("book")}Free guide: ${esc(nice(l.t))}</a>`);
  const d=l.d;curIds=d.q.map((_,k)=>qid(i,k));
  stageHead(kick,nice(d.t),stars(i));
  const ls=$("lesson");ls.className="pane brief";
  ls.innerHTML=`<p class="kick">Briefing · ${esc(nice(d.k))}</p>${d.body}
    <a class="guide-link" href="learn/${SLUGS[i]}.html">${ic("book")}Read the full guide for this stage</a>
    <div class="demo"><div class="demo-h"><h4>Try it: edit the example and run it</h4><div><button type="button" class="btn btn-ghost btn-sm" id="demoReset">Reset</button><button type="button" class="btn btn-alt btn-sm" id="demo">${ic("play")}Run</button></div></div>
    <div class="term"><div class="term-bar"><i></i><i></i><i></i>example.sql</div><textarea class="playground" id="demoEd" spellcheck="false" autocapitalize="off" autocomplete="off" aria-label="Example query you can edit">${esc(d.ex)}</textarea></div><div class="out" id="demoOut"></div></div>
    ${QUIZ[i]?quizHTML(i,QUIZ[i]):""}${startBtn("round")}`;
  $("exs").innerHTML=d.q.map((q,k)=>roundHTML(curIds[k],k,q,i,"Round",st.hint[curIds[k]]?10:15)).join("");
  const runDemo=()=>{const v=$("demoEd").value;hiTables(v);try{$("demoOut").innerHTML=table(run(v).r);sfx("click")}catch(e){$("demoOut").innerHTML=`<div class="err">${esc(e.message)}</div>`;sfx("bad")}};
  $("demo").onclick=runDemo;
  $("demoReset").onclick=()=>{$("demoEd").value=d.ex;grow($("demoEd"));$("demoOut").innerHTML=""};
  $("demoEd").oninput=e=>{grow(e.target);hiTables(e.target.value)};
  $("demoEd").onkeydown=e=>{if(e.key==="Enter"&&(e.ctrlKey||e.metaKey)){e.preventDefault();runDemo()}};
  if(QUIZ[i])bindQuiz(i,QUIZ[i]);
  roundsNav("Round");openStage();clearBox();
}
function paywall(kick,title,extra){
  const rest=LV.slice(FREE_COUNT),qs=rest.reduce((s,x)=>s+x.n,0);
  $("stage").classList.add("is-solo");curIds=[];$("exs").innerHTML="";$("rounds").innerHTML="";
  stageHead(kick,title,null);
  const ls=$("lesson");ls.hidden=false;ls.className="pane paywall";
  ls.innerHTML=`${coin(96)}<p class="eyebrow"><i></i>Insert coin to continue</p><h2>Unlock the full quest</h2>
    <p>You've reached the end of free play. Unlock everything once and keep it forever.</p>
    <div class="perks"><div><b>${rest.length}</b>more stages</div><div><b>${qs}</b>more challenges</div><div><b>4</b>boss projects</div><div><b>1</b>certificate</div></div>
    <div class="price">${CONFIG.PRICE}<small>one-time payment</small></div>
    <div class="clear-cta"><button type="button" class="btn btn-gold btn-xl" data-buy>${ic("unlock")}Unlock the full quest</button></div>
    <button type="button" class="linkbtn" data-code>Already paid? Enter your access code</button>${extra||""}`;
}
function clearBox(){
  const i=st.cur;
  if(i>=LV.length||!lvlDone(i)){$("clear").innerHTML="";return}
  const last=i===LV.length-1,nextPaid=isPaid(i+1)&&!unlocked,s=stars(i),hs=document.querySelector(".sh-stars");
  if(hs)hs.innerHTML=starsHTML(s);
  const next=last?(finReachable()?`<button type="button" class="btn btn-gold" data-go="${LV.length}">Boss rush${ic("right")}</button>`:""):nextPaid?`<button type="button" class="btn btn-gold" data-buy>${ic("unlock")}Unlock stage ${i+2} and beyond · ${CONFIG.PRICE}</button>`:`<button type="button" class="btn btn-gold" data-go="${i+1}">Next: ${esc(nice(LV[i+1].t))}${ic("right")}</button>`;
  $("clear").innerHTML=`<div class="clear"><i class="bulbs"></i><p class="kick">Stage ${pad2(i+1)} complete</p><h3>${last?"Quest clear!":"Stage clear!"}</h3>${starsHTML(s)}
    <p class="nudge">${s===3?"Flawless run. No hints used.":"Tip: clear a stage without hints to earn all three stars."}${me?"":` <span id="nudge">Don't lose your progress: <button type="button" data-auth="signup">create a free account</button>.</span>`}</p>
    <div class="clear-cta"><button type="button" class="btn btn-ghost" data-nav="hub">${ic("grid")}Stage select</button>${next}</div></div>`;
}
function deny(i,msg){const b=$("path").querySelector(`[data-i="${i}"]`);if(b){b.classList.remove("shake");void b.offsetWidth;b.classList.add("shake")}sfx("bad");toast(msg)}
function go(i){
  if(i>=LV.length){
    if((unlocked||owner)&&!stageOpen(i))return deny(i,i===LV.length?"Finish stage 24 to open the projects":i===LV.length+4?"Finish all 4 projects to get your certificate":`Finish project ${i-LV.length} first`);
  }else if(canSee(i)&&!reachable(i))return deny(i,"Finish stage "+i+" first");
  st.cur=i;save();sfx("click");show("stage");
}

/* ---------- checking an answer ---------- */
function act(a,id){
  const isP=id[0]==="p",[i,k]=(isP?id.slice(1):id).split("-").map(Number),q=isP?PROJ[i].tasks[k]:LV[i].d.q[k];
  const box=$("ex-"+id),ta=box.querySelector("textarea"),fb=box.querySelector(".fbs"),out=box.querySelector(".out");
  const sql=ta.value;st.drafts[id]=sql;
  const hint=t=>`<div class="fb hint">${ic("bulb")}<span>${t}</span></div>`;
  if(a==="hint"){st.hint[id]=st.hint[id]||!st.done[id];fb.innerHTML=hint(esc(q.h));save();return}
  if(a==="sol"){st.hint[id]=true;ta.value=q.s+";";grow(ta);st.drafts[id]=ta.value;fb.innerHTML=hint("Here's one correct answer. Read it, then press Check.");save();return}
  try{
    if(a==="run"){fb.innerHTML="";out.innerHTML=table(run(sql).r);sfx("click");save();return}
    const r=check(q,sql);out.innerHTML=table(r.shown);
    if(r.ok){
      const first=!st.done[id];st.done[id]=true;if(isP){st.sols=st.sols||{};st.sols[id]=sql}save();
      const XPV=isP?(st.hint[id]?20:25):(st.hint[id]?10:15),W=["Nice!","Great shot!","Perfect!","You got it!","Boom!"],nx=firstOpen();
      fb.innerHTML=`<div class="fb ok"><b>${ic("check")}${W[Math.floor(Math.random()*W.length)]}</b><span>+${XPV} XP</span></div>`+(nx?`<div class="fb-next"><button type="button" class="btn btn-go" data-rt-go="${nx}">Next ${isP?"task":"round"}${ic("right")}</button></div>`:"");
      box.classList.add("solved","pop");box.querySelector(".num").innerHTML=ic("check");box.querySelector('[data-a="sol"]')?.remove();
      if(first){setCombo(combo+1);popXP(box.querySelector('[data-a="check"]'),`+${XPV} XP`);toast(combo>=2?`Combo x${combo} · +${XPV} XP`:`+${XPV} XP`);sfx(combo>=3?"coin":"ok")}else sfx("ok");
      progress();stats();
      if(isP?projDone(i):lvlDone(i)){
        if(isP){if(first){st.pdate=st.pdate||{};st.pdate[i]=st.pdate[i]||new Date().toISOString().slice(0,10);save()}renderProjDownloads(i);projClear(i)}else clearBox();
        if(first){confetti();setTimeout(()=>sfx("clear"),250);setTimeout(()=>$("clear").scrollIntoView({behavior:"smooth",block:"center"}),400)}
      }
    }else{
      st.tries[id]=(st.tries[id]||0)+1;save();
      setCombo(0);sfx("bad");fb.innerHTML=`<div class="fb no">${esc(r.msg)}</div>`;box.classList.remove("shake","pop");void box.offsetWidth;box.classList.add("shake");
      if(st.tries[id]===2&&!box.querySelector('[data-a="sol"]'))box.querySelector(".kbd").insertAdjacentHTML("beforebegin",solBtn(id));
    }
  }catch(e){
    st.tries[id]=(st.tries[id]||0)+1;save();out.innerHTML="";
    setCombo(0);sfx("bad");fb.innerHTML=`<div class="fb no">SQL error</div><div class="err">${esc(e.message)}</div>`;
  }
}

/* ---------- boss projects + certificate ---------- */
function renderStage(n){
  if(!PROJ.length)return paywall("Boss rush · Portfolio","Final projects","");
  const k=n-LV.length;if(k<4)renderProject(k);else renderCertStage();
}
function renderProject(pi){
  const p=PROJ[pi];curIds=p.tasks.map((_,k)=>`p${pi}-${k}`);
  stageHead(`Boss rush · Project ${pi+1} of 4`,p.t,pstars(pi));
  const ls=$("lesson");ls.className="pane brief";
  ls.innerHTML=`<p class="kick">The brief · Real-world project</p><p>${esc(p.brief)}</p>
    <p>Answer it with ${p.tasks.length} queries on the shop database. Each task is worth <b>25 XP</b>. When the project is complete, you can <b>download it as a portfolio piece</b> for your CV, LinkedIn or GitHub.</p>
    <div id="projDl"></div>${startBtn("task")}`;
  $("exs").innerHTML=p.tasks.map((q,k)=>roundHTML(curIds[k],k,q,LV.length-1,"Task",st.hint[curIds[k]]?20:25)).join("");
  roundsNav("Task");openStage();
  if(projDone(pi)){renderProjDownloads(pi);projClear(pi);setTab(0)}
}
function projClear(pi){
  const last=pi===3,hs=document.querySelector(".sh-stars");if(hs)hs.innerHTML=starsHTML(pstars(pi));
  $("clear").innerHTML=`<div class="clear"><i class="bulbs"></i><p class="kick">Project ${pi+1} of 4 complete</p><h3>Boss down!</h3>${starsHTML(pstars(pi))}
    <p class="nudge">Your portfolio report is ready to download in the briefing tab.</p>
    <div class="clear-cta"><button type="button" class="btn btn-ghost" data-rt-go="0">${ic("download")}Get my report</button><button type="button" class="btn btn-gold" data-go="${LV.length+pi+1}">${last?"Get your certificate":`Next: Project ${pi+2}`}${ic("right")}</button></div></div>`;
}
function reqsHTML(){
  const L=levelsDone();
  return `<div class="${L===LV.length?"ok":""}"><span>${ic("grid")}Clear all ${LV.length} stages</span><b>${L===LV.length?"Done":L+"/"+LV.length}</b></div>`+
    PROJ.map((p,pi)=>`<div class="${projDone(pi)?"ok":""}"><span>${ic(PROJ_ICONS[pi])}Project ${pi+1}: ${esc(p.t)}</span><b>${projDone(pi)?"Done":p.tasks.filter((_,k)=>st.done[`p${pi}-${k}`]).length+"/"+p.tasks.length}</b></div>`).join("");
}
function renderCertStage(){
  $("stage").classList.add("is-solo");curIds=[];$("exs").innerHTML="";$("rounds").innerHTML="";
  stageHead("Finale · The finish line","Your certificate",null);
  const ls=$("lesson"),done=finalDone();ls.hidden=false;ls.className="pane brief";
  ls.innerHTML=`<p>${done?"You did it: all 24 stages and the 4 real-world projects. Here is your SQL Quest certificate, with your name and the level you earned from your XP.":"Your certificate unlocks when everything below is complete."}</p>
    <div class="reqs" id="finProg">${reqsHTML()}</div><div id="certBox"></div>`;
  renderCert();
}

/* ---------- screens + routing ---------- */
function show(v,push){
  view=v;document.documentElement.dataset.view=v;
  if(push!==false){const h=v==="attract"?"#welcome":v==="hub"?"#play":"#stage";if(location.hash!==h)history.pushState(null,"",location.pathname+location.search+h)}
  document.querySelectorAll(".hdr-nav [data-nav]").forEach(b=>b.classList.toggle("on",v!=="attract"));
  $("setPop").hidden=true;$("deck").classList.remove("open");window.scrollTo({top:0});
  if(v==="attract")wlDemo();else if(window.alasql||v==="hub")render();
}
window.addEventListener("popstate",()=>{const h=location.hash;show(h==="#stage"?"stage":h==="#play"?"hub":"attract",false)});
function enterGame(then){
  try{localStorage.setItem("sq_welcome","seen")}catch(e){}
  sfx("clear");
  if(then){show("hub");setTimeout(then,150)}
  else if(!solved()&&st.placed==null){st.cur=0;save();show("stage")}
  else show("hub");
}
let wlT=[];
function wlDemo(){
  wlT.forEach(clearTimeout);wlT=[];const box=$("wlCode");if(!box||view!=="attract")return;
  const q="SELECT name, city FROM customers WHERE age > 30;",kw=/\b(SELECT|FROM|WHERE)\b/g,on=b=>{$("wlRes").classList.toggle("on",b);$("wlOk").classList.toggle("on",b);$("wlScore").textContent=b?"0045":"0030"};
  const paint=t=>box.innerHTML=esc(t).replace(kw,'<span class="k">$1</span>')+'<span class="cur"></span>';
  on(false);
  if(matchMedia("(prefers-reduced-motion: reduce)").matches){paint(q);on(true);return}
  for(let n=0;n<=q.length;n++)wlT.push(setTimeout(()=>paint(q.slice(0,n)),500+n*45));
  const end=500+q.length*45;wlT.push(setTimeout(()=>on(true),end+350));wlT.push(setTimeout(wlDemo,end+5200));
}

/* ---------- events ---------- */
document.addEventListener("click",e=>{
  const t=e.target;let b;
  if(t.closest("[data-buy]"))buy();
  else if(t.closest("[data-code]"))openCode();
  else if((b=t.closest("[data-auth]")))openAuth(b.dataset.auth);
  else if((b=t.closest("[data-nav]")))show(b.dataset.nav);
  else if((b=t.closest("[data-go]")))go(+b.dataset.go);
  else if((b=t.closest(".tile[data-i]")))go(+b.dataset.i);
  else if((b=t.closest("[data-rt]"))){setTab(+b.dataset.rt,true);sfx("click")}
  else if((b=t.closest("[data-rt-go]"))){setTab(+b.dataset.rtGo,true);$("rounds").scrollIntoView({behavior:"smooth",block:"start"});sfx("click")}
  else if(t.closest("[data-start-place]"))enterGame(plStart);
  else if(t.closest("[data-start]"))enterGame();
  else if(t.closest("#deckBtn"))$("deck").classList.toggle("open");
  else if(t.closest("#deckX"))$("deck").classList.remove("open");
  if(!t.closest(".set-wrap"))$("setPop").hidden=true;
});
$("logoHome").onclick=e=>{e.preventDefault();show("attract")};
$("exs").addEventListener("click",e=>{const c=e.target.closest("[data-ins]");if(c){insertAt($("ex-"+c.dataset.id).querySelector("textarea"),c.dataset.ins);sfx("click");return}const b=e.target.closest("button[data-a]");if(b)act(b.dataset.a,b.dataset.id)});
$("exs").addEventListener("keydown",e=>{
  const t=e.target;if(t.tagName!=="TEXTAREA")return;
  if(e.key==="Enter"&&(e.ctrlKey||e.metaKey)){e.preventDefault();act("check",t.dataset.id)}
  else if(e.key==="Tab"&&!e.shiftKey){e.preventDefault();const s=t.selectionStart;t.setRangeText("  ",s,t.selectionEnd,"end");grow(t)}
});
$("exs").addEventListener("input",e=>{const t=e.target;if(t.dataset.id){grow(t);hiTables(t.value);st.drafts[t.dataset.id]=t.value;save()}});
$("setBtn").onclick=e=>{e.stopPropagation();const p=$("setPop"),o=p.hidden;p.hidden=!o;$("setBtn").setAttribute("aria-expanded",o)};
$("reset").onclick=e=>{e.stopPropagation();const b=$("reset");if(b.dataset.sure){st={done:{},hint:{},tries:{},drafts:{},quiz:{},cur:0};save();delete b.dataset.sure;b.textContent="Reset";$("setPop").hidden=true;show("hub");toast("Progress reset")}else{b.dataset.sure=1;b.textContent="Tap again to confirm";setTimeout(()=>{delete b.dataset.sure;b.textContent="Reset"},3000)}};
$("ownerOff").onclick=()=>{setOwner(false);$("setPop").hidden=true;toast("Owner mode off");render()};
function setSkin(k){document.documentElement.dataset.skin=k;try{localStorage.setItem("sq_skin",k)}catch(e){}document.querySelectorAll(".skins button").forEach(b=>b.setAttribute("aria-pressed",b.dataset.skin===k))}
document.querySelectorAll(".skins button").forEach(b=>b.onclick=()=>{setSkin(b.dataset.skin);sfx("click")});
setSkin(document.documentElement.dataset.skin||"ultra");
const soundLbl=()=>$("sound").setAttribute("aria-pressed",soundOn);soundLbl();
$("sound").onclick=()=>{soundOn=!soundOn;try{localStorage.setItem("sq_sound",soundOn?"on":"off")}catch(e){}soundLbl();sfx("click")};
function openCode(){$("setPop").hidden=true;$("codeErr").textContent="";$("codeIn").value="";$("codeDlg").showModal()}
$("codeGo").onclick=async e=>{e.preventDefault();let v=$("codeIn").value.trim();if(/^OWNER-/i.test(v)){const hx=[...new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(v.slice(6))))].map(b=>b.toString(16).padStart(2,"0")).join("");if(hx!==OWNER_HASH){$("codeErr").textContent="That code didn't work. Check it and try again.";return}if(!unlocked){let c=null;try{c=localStorage.getItem("sq_code")}catch(_){}if(!c||!(await tryKey(c))){$("codeErr").textContent="Enter your access code first, then the owner code.";return}}setOwner(true);$("codeDlg").close();toast("Owner mode on: every stage is open");render();return}const ok=await tryKey(v);if(ok){$("codeDlg").close();afterUnlock($("codeIn").value.trim())}else $("codeErr").textContent="That code didn't work. Check it and try again."};
$("copyCode").onclick=()=>{navigator.clipboard?.writeText($("okCode").textContent).then(()=>toast("Code copied"),()=>{})};
function afterUnlock(code){$("okCode").textContent=code;$("okDlg").showModal();confetti();render()}
document.querySelectorAll(".pr").forEach(e=>e.textContent=CONFIG.PRICE);
$("yr").textContent=new Date().getFullYear();

/* ---------- boot ---------- */
/* ---------- automatic unlock: Stripe -> server marks paid/{uid} -> site reads the unlock code ---------- */
const PAY_API="https://sqlquest-pay.zaidelkarim7.workers.dev";
let retPaid=null,paidPolling=false;
async function checkPaid(){
  if(!FB||!fuser||unlocked||paidPolling||/__PAY/.test(PAY_API))return;
  paidPolling=true;const tries=retPaid?20:1;
  if(retPaid)toast("Confirming your payment…");
  try{
    for(let n=0;n<tries;n++){
      let d=null;try{const tok=await fuser.getIdToken();const r=await fetch(PAY_API+"/check",{method:"POST",headers:{Authorization:"Bearer "+tok}});d=await r.json()}catch(e){}
      if(d&&d.paid&&d.code&&await tryKey(d.code)){
        recordPayment(d.session||retPaid||"stripe");syncNow();
        if(retPaid){$("okTitle").textContent="Payment confirmed!";$("okMsg").textContent="Thanks! Full access is now saved to your account ("+(me&&me.email||"")+"). It works on every device you log in on. Your access code, just in case:";afterUnlock(d.code)}
        else render();
        retPaid=null;return;
      }
      if(n<tries-1)await new Promise(r=>setTimeout(r,2000));
    }
    if(retPaid)toast("Payment received but not linked yet. Refresh in a minute, or contact us.");
  }finally{paidPolling=false}
}
var boot_done=false;
async function boot(){
  const db=fresh(),TC={customers:"var(--p1)",products:"var(--p3)",orders:"var(--ok)"},RW={};
  TABLES.forEach(([t])=>RW[t]=db.exec("SELECT * FROM "+t));
  $("tables").innerHTML=`<div class="dbtabs" role="tablist" aria-label="Tables">${TABLES.map(([t],k)=>`<button type="button" role="tab" data-t="${t}" aria-selected="${!k}"><span class="tdot" style="background:${TC[t]}"></span>${t}<small>${RW[t].length}</small></button>`).join("")}</div>`+
    TABLES.map(([t,c],k)=>`<div class="dbpane" data-t="${t}"${k?" hidden":""}><div class="tcols">${c.split(", ").map(x=>`<code class="${/(^id$|_id$)/.test(x)?"k":""}">${x}</code>`).join("")}</div>${table(RW[t])}<p class="dbfoot">${RW[t].length} rows · <b>${t}</b></p></div>`).join("");
  $("tables").querySelectorAll("[data-t][role=tab]").forEach(b=>b.onclick=()=>showTable(b.dataset.t));
  const url=new URL(location.href),u=url.searchParams.get("unlock"),paid=url.searchParams.get("paid");
  let fresh_=false;
  if(paid&&!u){retPaid=String(paid).replace(/[^A-Za-z0-9_-]/g,"").slice(0,120)||"stripe";url.searchParams.delete("paid");history.replaceState(null,"",url.pathname+(url.search||"")+url.hash);if(!FB)toast("Thanks! Log in to get your full access.")}
  if(u){url.searchParams.delete("unlock");url.searchParams.delete("paid");history.replaceState(null,"",url.pathname+(url.search||"")+url.hash);if(await tryKey(u))fresh_=true;else toast("That unlock link didn't work")}
  if(!unlocked){let c=null;try{c=localStorage.getItem("sq_code")}catch(e){}if(c)await tryKey(c)}
  if(st.cur>LV.length+4||(st.cur<LV.length&&canSee(st.cur)&&!reachable(st.cur)))st.cur=0;
  stats();renderAuth();show(view,false);ads();
  if(FB)fbInit();else{await handleHash();if(auth&&!me)afterLogin(true)}
  if(fresh_&&paid){recordPayment(paid);$("okTitle").textContent="Payment confirmed!";
    $("okMsg").textContent=me?"Thanks! Full access is now saved to your account ("+me.email+") and this browser. Your access code, just in case:":"Thanks! Full access is saved in this browser. Log in to save it to your account too. Your access code:";
    if(me)syncNow();else $("okDlg").addEventListener("close",()=>{if(!me)openAuth("login")},{once:true})}
  if(fresh_)afterUnlock(u.trim());
  boot_done=true;payAfterLogin();
}
stats();renderAuth();show(view,false);
const SRC=["https://cdn.jsdelivr.net/npm/alasql@4.4.0/dist/alasql.min.js","https://unpkg.com/alasql@4.4.0/dist/alasql.min.js","https://cdnjs.cloudflare.com/ajax/libs/alasql/4.4.0/alasql.min.js","https://cdn.jsdelivr.net/npm/alasql@1.7.3/dist/alasql.min.js"];
const load=k=>{
  if(k>=SRC.length){$("lesson").innerHTML="<p>The SQL engine could not load. Check your connection and reload the page.</p>";return}
  const s=document.createElement("script");s.src=SRC[k];s.onload=()=>window.alasql?boot():load(k+1);s.onerror=()=>load(k+1);document.head.appendChild(s);
};
load(0);

})();
