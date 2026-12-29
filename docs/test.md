# Same Program in Java, PHP, Node.js, Python, Go and C#

## Example: Shopping Cart

Each version does the same work:

1. Defines a `Product`, a `CartItem` and a `ShoppingCart`.
2. Adds items to the cart and rejects a quantity of 0 with an error.
3. Calculates the subtotal, a 10% discount (when the subtotal is 500 or more) and 5% tax.
4. Prints a formatted receipt.

### Expected output (identical for all six)

```text
Error: Quantity must be greater than 0
---------- RECEIPT ----------
Laptop     x1     999.99
Mouse      x2      51.00
Keyboard   x1      45.00
-----------------------------
Subtotal:       1095.99
Discount:       -109.60
Tax (5%):         49.32
Total:          1035.71
```

---

## 1. Java

File: `Main.java` → run with `javac Main.java && java Main`

```java
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

public class Main {

    static class Product {
        private final String name;
        private final double price;

        Product(String name, double price) {
            this.name = name;
            this.price = price;
        }

        String getName() { return name; }
        double getPrice() { return price; }
    }

    static class CartItem {
        private final Product product;
        private final int quantity;

        CartItem(Product product, int quantity) {
            this.product = product;
            this.quantity = quantity;
        }

        Product getProduct() { return product; }
        int getQuantity() { return quantity; }
        double getTotal() { return product.getPrice() * quantity; }
    }

    static class ShoppingCart {
        private static final double DISCOUNT_RATE = 0.10;
        private static final double DISCOUNT_THRESHOLD = 500.0;
        private static final double TAX_RATE = 0.05;

        private final List<CartItem> items = new ArrayList<>();

        void addItem(Product product, int quantity) {
            if (quantity <= 0) {
                throw new IllegalArgumentException("Quantity must be greater than 0");
            }
            items.add(new CartItem(product, quantity));
        }

        double getSubtotal() {
            double subtotal = 0;
            for (CartItem item : items) {
                subtotal += item.getTotal();
            }
            return subtotal;
        }

        double getDiscount() {
            double subtotal = getSubtotal();
            return subtotal >= DISCOUNT_THRESHOLD ? subtotal * DISCOUNT_RATE : 0;
        }

        double getTax() {
            return (getSubtotal() - getDiscount()) * TAX_RATE;
        }

        double getTotal() {
            return getSubtotal() - getDiscount() + getTax();
        }

        void printReceipt() {
            System.out.println("---------- RECEIPT ----------");
            for (CartItem item : items) {
                System.out.println(String.format(Locale.US, "%-10s x%d %10.2f",
                        item.getProduct().getName(), item.getQuantity(), item.getTotal()));
            }
            System.out.println("-----------------------------");
            System.out.println(String.format(Locale.US, "%-12s %10.2f", "Subtotal:", getSubtotal()));
            System.out.println(String.format(Locale.US, "%-12s %10.2f", "Discount:", -getDiscount()));
            System.out.println(String.format(Locale.US, "%-12s %10.2f", "Tax (5%):", getTax()));
            System.out.println(String.format(Locale.US, "%-12s %10.2f", "Total:", getTotal()));
        }
    }

    public static void main(String[] args) {
        Product laptop = new Product("Laptop", 999.99);
        Product mouse = new Product("Mouse", 25.50);
        Product keyboard = new Product("Keyboard", 45.00);

        ShoppingCart cart = new ShoppingCart();
        cart.addItem(laptop, 1);
        cart.addItem(mouse, 2);
        cart.addItem(keyboard, 1);

        try {
            cart.addItem(mouse, 0);
        } catch (IllegalArgumentException e) {
            System.out.println("Error: " + e.getMessage());
        }

        cart.printReceipt();
    }
}
```

---

## 2. PHP (8.1+)

File: `main.php` → run with `php main.php`

```php
<?php

class Product
{
    public function __construct(
        public readonly string $name,
        public readonly float $price
    ) {}
}

class CartItem
{
    public function __construct(
        public readonly Product $product,
        public readonly int $quantity
    ) {}

    public function getTotal(): float
    {
        return $this->product->price * $this->quantity;
    }
}

class ShoppingCart
{
    private const DISCOUNT_RATE = 0.10;
    private const DISCOUNT_THRESHOLD = 500.0;
    private const TAX_RATE = 0.05;

    /** @var CartItem[] */
    private array $items = [];

    public function addItem(Product $product, int $quantity): void
    {
        if ($quantity <= 0) {
            throw new InvalidArgumentException("Quantity must be greater than 0");
        }
        $this->items[] = new CartItem($product, $quantity);
    }

    public function getSubtotal(): float
    {
        $subtotal = 0.0;
        foreach ($this->items as $item) {
            $subtotal += $item->getTotal();
        }
        return $subtotal;
    }

    public function getDiscount(): float
    {
        $subtotal = $this->getSubtotal();
        return $subtotal >= self::DISCOUNT_THRESHOLD ? $subtotal * self::DISCOUNT_RATE : 0.0;
    }

    public function getTax(): float
    {
        return ($this->getSubtotal() - $this->getDiscount()) * self::TAX_RATE;
    }

    public function getTotal(): float
    {
        return $this->getSubtotal() - $this->getDiscount() + $this->getTax();
    }

    public function printReceipt(): void
    {
        echo "---------- RECEIPT ----------" . PHP_EOL;
        foreach ($this->items as $item) {
            printf("%-10s x%d %10.2f" . PHP_EOL, $item->product->name, $item->quantity, $item->getTotal());
        }
        echo "-----------------------------" . PHP_EOL;
        printf("%-12s %10.2f" . PHP_EOL, "Subtotal:", $this->getSubtotal());
        printf("%-12s %10.2f" . PHP_EOL, "Discount:", -$this->getDiscount());
        printf("%-12s %10.2f" . PHP_EOL, "Tax (5%):", $this->getTax());
        printf("%-12s %10.2f" . PHP_EOL, "Total:", $this->getTotal());
    }
}

$laptop = new Product("Laptop", 999.99);
$mouse = new Product("Mouse", 25.50);
$keyboard = new Product("Keyboard", 45.00);

$cart = new ShoppingCart();
$cart->addItem($laptop, 1);
$cart->addItem($mouse, 2);
$cart->addItem($keyboard, 1);

try {
    $cart->addItem($mouse, 0);
} catch (InvalidArgumentException $e) {
    echo "Error: " . $e->getMessage() . PHP_EOL;
}

$cart->printReceipt();
```

---

## 3. Node.js

File: `main.js` → run with `node main.js`

```javascript
class Product {
  constructor(name, price) {
    this.name = name;
    this.price = price;
  }
}

class CartItem {
  constructor(product, quantity) {
    this.product = product;
    this.quantity = quantity;
  }

  getTotal() {
    return this.product.price * this.quantity;
  }
}

class ShoppingCart {
  static DISCOUNT_RATE = 0.1;
  static DISCOUNT_THRESHOLD = 500;
  static TAX_RATE = 0.05;

  #items = [];

  addItem(product, quantity) {
    if (quantity <= 0) {
      throw new Error('Quantity must be greater than 0');
    }
    this.#items.push(new CartItem(product, quantity));
  }

  getSubtotal() {
    return this.#items.reduce((sum, item) => sum + item.getTotal(), 0);
  }

  getDiscount() {
    const subtotal = this.getSubtotal();
    return subtotal >= ShoppingCart.DISCOUNT_THRESHOLD ? subtotal * ShoppingCart.DISCOUNT_RATE : 0;
  }

  getTax() {
    return (this.getSubtotal() - this.getDiscount()) * ShoppingCart.TAX_RATE;
  }

  getTotal() {
    return this.getSubtotal() - this.getDiscount() + this.getTax();
  }

  printReceipt() {
    const row = (label, value) => `${label.padEnd(12)} ${value.toFixed(2).padStart(10)}`;

    console.log('---------- RECEIPT ----------');
    for (const item of this.#items) {
      console.log(`${item.product.name.padEnd(10)} x${item.quantity} ${item.getTotal().toFixed(2).padStart(10)}`);
    }
    console.log('-----------------------------');
    console.log(row('Subtotal:', this.getSubtotal()));
    console.log(row('Discount:', -this.getDiscount()));
    console.log(row('Tax (5%):', this.getTax()));
    console.log(row('Total:', this.getTotal()));
  }
}

const laptop = new Product('Laptop', 999.99);
const mouse = new Product('Mouse', 25.5);
const keyboard = new Product('Keyboard', 45.0);

const cart = new ShoppingCart();
cart.addItem(laptop, 1);
cart.addItem(mouse, 2);
cart.addItem(keyboard, 1);

try {
  cart.addItem(mouse, 0);
} catch (e) {
  console.log(`Error: ${e.message}`);
}

cart.printReceipt();
```

---

## 4. Python (3.8+)

File: `main.py` → run with `python3 main.py`

```python
from dataclasses import dataclass, field
from typing import List


@dataclass(frozen=True)
class Product:
    name: str
    price: float


@dataclass
class CartItem:
    product: Product
    quantity: int

    def get_total(self) -> float:
        return self.product.price * self.quantity


@dataclass
class ShoppingCart:
    DISCOUNT_RATE = 0.10
    DISCOUNT_THRESHOLD = 500.0
    TAX_RATE = 0.05

    items: List[CartItem] = field(default_factory=list)

    def add_item(self, product: Product, quantity: int) -> None:
        if quantity <= 0:
            raise ValueError("Quantity must be greater than 0")
        self.items.append(CartItem(product, quantity))

    def get_subtotal(self) -> float:
        return sum(item.get_total() for item in self.items)

    def get_discount(self) -> float:
        subtotal = self.get_subtotal()
        return subtotal * self.DISCOUNT_RATE if subtotal >= self.DISCOUNT_THRESHOLD else 0.0

    def get_tax(self) -> float:
        return (self.get_subtotal() - self.get_discount()) * self.TAX_RATE

    def get_total(self) -> float:
        return self.get_subtotal() - self.get_discount() + self.get_tax()

    def print_receipt(self) -> None:
        print("---------- RECEIPT ----------")
        for item in self.items:
            print(f"{item.product.name:<10} x{item.quantity} {item.get_total():>10.2f}")
        print("-----------------------------")
        print(f"{'Subtotal:':<12} {self.get_subtotal():>10.2f}")
        print(f"{'Discount:':<12} {-self.get_discount():>10.2f}")
        print(f"{'Tax (5%):':<12} {self.get_tax():>10.2f}")
        print(f"{'Total:':<12} {self.get_total():>10.2f}")


def main() -> None:
    laptop = Product("Laptop", 999.99)
    mouse = Product("Mouse", 25.50)
    keyboard = Product("Keyboard", 45.00)

    cart = ShoppingCart()
    cart.add_item(laptop, 1)
    cart.add_item(mouse, 2)
    cart.add_item(keyboard, 1)

    try:
        cart.add_item(mouse, 0)
    except ValueError as e:
        print(f"Error: {e}")

    cart.print_receipt()


if __name__ == "__main__":
    main()
```

---

## Quick Comparison

| Concept            | Java                         | PHP                          | Node.js                     | Python                        |
| ------------------ | ---------------------------- | ---------------------------- | --------------------------- | ----------------------------- |
| Class definition   | `class Product { ... }`      | `class Product { ... }`      | `class Product { ... }`     | `@dataclass class Product:`   |
| Constructor        | `Product(String n, ...)`     | `__construct(...)`           | `constructor(...)`          | auto-generated by `@dataclass` |
| Constant           | `static final double`        | `private const`              | `static FIELD = ...`        | class attribute               |
| Private field      | `private`                    | `private`                    | `#items`                    | `_name` (by convention)       |
| List / array       | `List<CartItem>`             | `array`                      | `[]`                        | `List[CartItem]`              |
| Throw error        | `throw new IllegalArgument…` | `throw new InvalidArgument…` | `throw new Error(...)`      | `raise ValueError(...)`       |
| Catch error        | `catch (Exception e)`        | `catch (Exception $e)`       | `catch (e)`                 | `except ValueError as e:`     |
| Formatted output   | `String.format("%10.2f")`    | `printf("%10.2f")`           | `toFixed(2).padStart(10)`   | `f"{value:>10.2f}"`           |
| Sum a list         | `for` loop                   | `foreach` loop               | `reduce()`                  | `sum()`                       |
