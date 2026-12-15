"use strict";
/* ===========================================================================
   The definitions. Wording: Dr. Oldaker's Section 4.2 handout for Chapter 4,
   Hammack's Book of Proof (3rd ed.) for the rest. Markup: see cloze.js.
   =========================================================================== */
(function (root) {
const CZ = typeof module !== "undefined" && module.exports ? require("./cloze.js") : root.CZ;

const CHAPTERS = [
  {ch: 1, title: "Sets"},
  {ch: 3, title: "Counting"},
  {ch: 4, title: "Direct Proof"},
  {ch: 5, title: "Contrapositive Proof"},
  {ch: 6, title: "Proof by Contradiction"},
  {ch: 8, title: "Proofs Involving Sets"},
  {ch: 11, title: "Relations"},
  {ch: 12, title: "Functions"},
];

/* [id, chapter, term, reference, markup] */
const RAW = [
  ["1.1", 1, "ordered pair", "Definition 1.1",
    "An ordered pair is || <<a list (x, y) ;; a list>> of <<two things x and y ;; two things>>, enclosed in <<parentheses>> and separated by <<a comma>>."],
  ["1.2", 1, "Cartesian product", "Definition 1.2",
    "The Cartesian product of two sets A and B is || another set, denoted as <<A × B>> and defined as <<!A × B = {(a, b) : a ∈ A, b ∈ B} ;; {(a, b) : a ∈ A, b ∈ B} ;; A × B = {(a, b) : a ∈ A and b ∈ B} ;; {(a, b) : a ∈ A and b ∈ B}>>."],
  ["1.3", 1, "subset", "Definition 1.3",
    "Suppose A and B are sets. If || <<!every element of A>> is also <<!an element of B ;; in B>>, then we say A is a subset of B, and we denote this as <<A ⊆ B>>."],
  ["1.4", 1, "power set", "Definition 1.4",
    "If A is a set, the power set of A is || another set, denoted as <<𝒫(A)>> and defined to be <<!the set of all subsets of A ;; all subsets of A ;; {X : X ⊆ A}>>."],
  ["1.5a", 1, "union", "Definition 1.5",
    "Suppose A and B are sets. The union of A and B is the set || <<!A ∪ B = {x : x ∈ A or x ∈ B} ;; {x : x ∈ A or x ∈ B}>>."],
  ["1.5b", 1, "intersection", "Definition 1.5",
    "Suppose A and B are sets. The intersection of A and B is the set || <<!A ∩ B = {x : x ∈ A and x ∈ B} ;; {x : x ∈ A and x ∈ B}>>."],
  ["1.5c", 1, "difference", "Definition 1.5",
    "Suppose A and B are sets. The difference of A and B is the set || <<!A − B = {x : x ∈ A and x ∉ B} ;; {x : x ∈ A and x ∉ B}>>."],
  ["1.6", 1, "complement", "Definition 1.6",
    "Let A be a set with a universal set U. The complement of A, denoted Ā, is the set || Ā = <<!U − A>>."],

  ["3.2", 3, "n choose k", "Definition 3.2",
    "If n and k are integers, then $\\binom{n}{k}$ denotes || <<the number of subsets>> that can be made by <<choosing k elements>> from <<an n-element set ;; a set of n elements ;; a set with n elements>>."],

  ["4.1", 4, "even", "Section 4.2 handout",
    "An <<integer n>> is even if || <<!n = 2a>> <<~for some integer a ∈ ℤ ;; for some integer a ;; for some a ∈ ℤ>>."],
  ["4.2", 4, "odd", "Section 4.2 handout",
    "An <<integer n>> is odd if || <<!n = 2a + 1>> <<~for some integer a ∈ ℤ ;; for some integer a ;; for some a ∈ ℤ>>."],
  ["4.3", 4, "same parity", "Section 4.2 handout",
    "Two integers have the same parity if || <<!they are both even or they are both odd ;; they are both odd or they are both even>>."],
  ["4.4", 4, "divides", "Section 4.2 handout",
    "Suppose a and b are integers. We say that a divides b, written a ∣ b, if || <<!b = ac ;; ac = b ;; b = a * c>> <<~for some c ∈ ℤ ;; for some integer c ;; for some integer c ∈ ℤ>>."],
  ["4.5a", 4, "prime", "Section 4.2 handout",
    "A number <<n ∈ ℕ ;; natural number n ;; positive integer n>> is prime if || it has <<!exactly two>> <<positive divisors>>, <<1 and n ;; n and 1>>."],
  ["4.5b", 4, "composite", "Section 4.2 handout",
    "A number <<n ∈ ℕ ;; natural number n ;; positive integer n>> is composite if || it has <<!more than two>> <<positive divisors>>."],
  ["4.6a", 4, "greatest common divisor", "Section 4.2 handout",
    "The greatest common divisor of integers a and b, denoted gcd(a, b), is || <<the largest integer>> that <<divides both a and b ;; divides a and b>>."],
  ["4.6b", 4, "least common multiple", "Section 4.2 handout",
    "The least common multiple of non-zero integers a and b, denoted lcm(a, b), is || <<the smallest integer in ℕ ;; the smallest natural number ;; the smallest positive integer>> that is <<a multiple of both a and b ;; a multiple of a and b>>."],

  ["5.1", 5, "congruent modulo n", "Definition 5.1",
    "Given integers a and b and n ∈ ℕ, we say that a and b are congruent modulo n if || <<!n ∣ (a − b) ;; n ∣ a − b>>. We express this as <<a ≡ b (mod n) ;; a ≡ b mod n>>."],

  ["6.1a", 6, "rational", "Definition 6.1",
    "A <<real number x>> is rational if || <<!x = a/b>> <<~for some a, b ∈ ℤ ;; for some integers a and b ;; for some integers a, b>>."],
  ["6.1b", 6, "irrational", "Definition 6.1",
    "A <<real number x>> is irrational if || it is <<not rational>>, that is if <<!x ≠ a/b>> <<for every a, b ∈ ℤ ;; for every integers a and b ;; for every integers a, b>>."],

  ["8.1", 8, "perfect", "Definition 8.1",
    "A number <<p ∈ ℕ ;; natural number p ;; positive integer p>> is perfect if || it <<equals the sum ;; is the sum>> of its <<positive divisors>> <<less than itself ;; less than p>>."],

  ["11.1", 11, "relation on a set", "Definition 11.1",
    "A relation on a set A is || <<!a subset R ⊆ A × A ;; a subset of A × A ;; R ⊆ A × A ;; a subset R of A × A>>."],
  ["11.2a", 11, "reflexive", "Definition 11.2",
    "Suppose R is a relation on a set A. Relation R is reflexive if || <<!xRx>> <<~for every x ∈ A>>."],
  ["11.2b", 11, "symmetric", "Definition 11.2",
    "Suppose R is a relation on a set A. Relation R is symmetric if || <<!xRy implies yRx ;; if xRy then yRx>> <<~for all x, y ∈ A>>."],
  ["11.2c", 11, "transitive", "Definition 11.2",
    "Suppose R is a relation on a set A. Relation R is transitive if || whenever <<!xRy and yRz ;; (xRy and yRz)>>, then also <<!xRz>>."],
  ["11.3", 11, "equivalence relation", "Definition 11.3",
    "A relation R on a set A is an equivalence relation if || it is <<~reflexive>>, <<~symmetric>> and <<~transitive>>."],
  ["11.4", 11, "equivalence class", "Definition 11.4",
    "Suppose R is an equivalence relation on a set A. Given any element a ∈ A, the equivalence class containing a is || the subset <<!{x ∈ A : xRa}>> of A consisting of <<all the elements of A that relate to a>>. This set is denoted as <<[a]>>."],
  ["11.5", 11, "partition", "Definition 11.5",
    "A partition of a set A is || <<a set of non-empty subsets of A>>, such that <<the union of all the subsets equals A ;; the union of the subsets equals A ;; their union equals A>>, and <<the intersection of any two different subsets is ∅ ;; the intersection of any two different subsets is empty ;; any two different subsets are disjoint>>."],
  ["11.6", 11, "integers modulo n", "Definition 11.6",
    "Let n ∈ ℕ. The integers modulo n is the set || <<!ℤₙ = {[0], [1], [2], …, [n − 1]} ;; {[0], [1], [2], …, [n − 1]} ;; ℤₙ = {[0], [1], …, [n − 1]} ;; {[0], [1], …, [n − 1]}>>."],
  ["11.7", 11, "relation from A to B", "Definition 11.7",
    "A relation from a set A to a set B is || <<!a subset R ⊆ A × B ;; a subset of A × B ;; R ⊆ A × B ;; a subset R of A × B>>."],

  ["12.1", 12, "function", "Definition 12.1",
    "Suppose A and B are sets. A function f from A to B (denoted as f : A → B) is || <<a relation f ⊆ A × B ;; a relation from A to B ;; a relation f ⊆ A × B from A to B>> satisfying the property that <<for each a ∈ A>> the relation f contains <<!exactly one>> <<ordered pair of form (a, b) ;; ordered pair of the form (a, b) ;; ordered pair (a, b)>>."],
  ["12.2a", 12, "domain", "Definition 12.2",
    "For a function f : A → B, || <<!the set A ;; ?A>> is called the domain of f."],
  ["12.2b", 12, "codomain", "Definition 12.2",
    "For a function f : A → B, || <<!the set B ;; ?B>> is called the codomain of f."],
  ["12.2c", 12, "range", "Definition 12.2",
    "For a function f : A → B, the range of f is the set || <<!{f(a) : a ∈ A} ;; {b : (a, b) ∈ f}>>."],
  ["12.3", 12, "equal functions", "Definition 12.3",
    "Two functions f : A → B and g : A → D are equal if || <<f = g>> (as sets). Equivalently, <<!f = g if and only if f(x) = g(x)>> <<~for every x ∈ A>>."],
  ["12.4a", 12, "injective", "Definition 12.4",
    "A function f : A → B is injective (or one-to-one) if || <<~for all a, a′ ∈ A>>, <<!a ≠ a′ implies f(a) ≠ f(a′) ;; f(a) = f(a′) implies a = a′ ;; if a ≠ a′ then f(a) ≠ f(a′) ;; if f(a) = f(a′) then a = a′>>."],
  ["12.4b", 12, "surjective", "Definition 12.4",
    "A function f : A → B is surjective (or onto B) if || <<for every b ∈ B>> <<there is an a ∈ A>> with <<f(a) = b>>."],
  ["12.4c", 12, "bijective", "Definition 12.4",
    "A function f : A → B is bijective if || f is both <<~injective>> and <<~surjective ;; onto>>."],
  ["12.5", 12, "composition", "Definition 12.5",
    "Suppose f : A → B and g : B → C are functions with the property that the codomain of f equals the domain of g. The composition of f with g is || another function, denoted as <<g ∘ f>> and defined as follows: If x ∈ A, then <<!g ∘ f(x) = g(f(x)) ;; (g ∘ f)(x) = g(f(x))>>."],
  ["12.6", 12, "identity function", "Definition 12.6",
    "For a set A, the identity function on A is || the function <<i_A : A → A>> defined as <<!i_A(x) = x>> <<~for every x ∈ A>>."],
  ["12.7", 12, "inverse relation", "Definition 12.7",
    "Given a relation R from A to B, the inverse relation of R is || the relation from B to A defined as <<!R⁻¹ = {(y, x) : (x, y) ∈ R} ;; {(y, x) : (x, y) ∈ R}>>."],
  ["12.8", 12, "inverse function", "Definition 12.8",
    "If f : A → B is bijective then its inverse is || the function <<f⁻¹ : B → A>>. The functions f and f⁻¹ obey the equations <<!~f⁻¹ ∘ f = i_A>> and <<!~f ∘ f⁻¹ = i_B>>."],
  ["12.9a", 12, "image", "Definition 12.9",
    "Suppose f : A → B is a function. If X ⊆ A, the image of X is the set || <<!f(X) = {f(x) : x ∈ X} ;; {f(x) : x ∈ X}>> ⊆ B."],
  ["12.9b", 12, "preimage", "Definition 12.9",
    "Suppose f : A → B is a function. If Y ⊆ B, the preimage of Y is the set || <<!f⁻¹(Y) = {x ∈ A : f(x) ∈ Y} ;; {x ∈ A : f(x) ∈ Y}>> ⊆ A."],
];

const DEFS = RAW.map(([id, ch, term, ref, mk]) => CZ.parse({id, ch, term, ref}, mk));

const DATA = {CHAPTERS, DEFS};
if (typeof module !== "undefined" && module.exports) module.exports = DATA;
else root.DATA = DATA;
})(typeof window !== "undefined" ? window : globalThis);
