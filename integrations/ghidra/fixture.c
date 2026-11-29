/* Original REX test fixture. Not derived from third-party software. */
#if defined(__GNUC__) || defined(__clang__)
#define NOINLINE __attribute__((noinline))
#else
#define NOINLINE
#endif
NOINLINE int rex_fixture_leaf(int x) { return x + 7; }
NOINLINE int rex_fixture_middle(int x) { return rex_fixture_leaf(x) * 2; }
int main(void) { return rex_fixture_middle(3) == 20 ? 0 : 1; }
