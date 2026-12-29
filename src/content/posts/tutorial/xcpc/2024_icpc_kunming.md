---
title: "2024 ICPC 昆明邀请赛题解"
date: 2025-01-12
updated: 2025-06-08
category: tutorial
tags: ["geometry", "math", "icpc"]
description: "2024 ICPC 昆明邀请赛补题记录，包含 Italian Cuisine（旋转卡壳双指针）与 Relearn through Review（差分 GCD 性质）两道题。"
---
## Italian Cuisine

### 题意描述

按照逆时针顺序给出一个多边形上的所有点，并给出其内部一个圆。考虑连接多边形的两个顶点，并使其与圆不相交，问多边形不含圆的一侧的最大面积是多少？

数据规模为 $10^5$。

### 解题思路

采用类似旋转卡壳的思路。逆时针依次考虑多边形的每一个顶点，对于每个顶点都考虑使这一侧不含圆且面积最大的分割方案。形象地讲，就是维护一个线段在多边形内部不断旋转寻找最优方案。具体地说，需要维护两个指针分别指向该线段的两个顶点，两个顶点依次向后更新，保证总是最优。

### 参考代码

```cpp
#include <iostream>
#include <cmath>
using namespace std;

using point_t = long long;
constexpr point_t eps = 1e-8;

// 点与向量
template <typename T>
struct point {
    T x, y;

    const bool operator == (const point &a) const { return abs(x - a.x) <= eps && abs(y - a.y) <= eps; }
    const point operator + (const point &a) const { return (point) {x + a.x, y + a.y}; }
    const point operator - (const point &a) const { return (point) {x - a.x, y - a.y}; }
    const point operator - () const { return (point) {-x, -y}; }
    const point operator * (const T &k) const { return (point) {x * k, y * k}; }
    const point operator / (const T &k) const { return (point) {x / k, y / k}; }
    const T operator * (const point &a) const { return x * a.x + y * a.y; } // 点积
    const T operator ^ (const point &a) const { return x * a.y - y * a.x; } // 叉积
    const T len2() const { return x * x + y * y; }
    const T dis2(const point &a) { return ((*this) - a).len2(); }
};

using Point = point<point_t>;
const int MAXN = 1e5 + 10;
Point pts[MAXN];

int main()
{
#ifndef ONLINE_JUDGE
    freopen("./in", "r", stdin);
#endif
    ios_base::sync_with_stdio(false);
    int t;
    cin >> t;
    while (t--) {
        int n;
        cin >> n;
        Point cir;
        int r;
        cin >> cir.x >> cir.y >> r;
        for (int i = 0; i < n; i++) {
            cin >> pts[i].x >> pts[i].y;
        }
        long long ans = 0, now = 0;
        for (int i = 0, j = 1; i < n; i++) {
            while (true) {
                int next_j = (j + 1) % n;
                long long cross = ((pts[next_j] - pts[i]) ^ (cir - pts[i]));
                if (cross <= 0 || (__int128_t) cross * cross < (__int128_t) r * r * pts[i].dis2(pts[next_j])) {
                    break;
                }
                cross = (pts[j] - pts[i]) ^ (pts[next_j] - pts[i]);
                now += abs(cross);
                j = next_j;
            }
            ans = max(ans, now);
            int next_i = (i + 1) % n;
            long long cross = (pts[j] - pts[i]) ^ (pts[next_i] - pts[i]);
            now -= abs(cross);
        }
        cout << ans << '\n';
    }
    return 0;
}
```

## Relearn through Review

### 题意描述

给定正整数序列 $a_1, \ldots, a_n$ 以及一个非负整数 $k$，你可以做出以下操作**最多一次**：选定两个整数 $l, r$ 满足 $1 \leq l \leq r \leq n$，并将每个 $l \leq i \leq r$，将 $a_i$ 赋值为 $a_i + k$。请最大化数列中所有数的最大公因数。

### 解题思路

对于一个确定的 $l, r$，操作后数列的最大公因数可以写成以下几项的最大公因数：

$$
\gcd(a_1, a_2, \ldots, a_l) \\
\gcd(a_{l + 1} + k, a_{l + 2} + k, \ldots, a_r + k) \\
\gcd(a_{r + 1}, \ldots, a_n)
$$

由最大公因数的性质，以及更相减损术可以得到：

$$
\begin{aligned}
 & \gcd(a_{l + 1} + k, a_{l + 2} + k, \ldots, a_r + k) \\
= & \gcd(a_{l + 1} + k, |a_{l + 2} - a_{l + 1}|, \ldots, |a_r - a_{r - 1}|) 
\end{aligned}
$$

也就是说，操作后数列的最大公因数可以写成以下几项的最大公因数：

$$
\gcd(a_1, a_2, \ldots, a_l) \\
a_{l + 1} + k \\
\gcd(|a_{l + 2} - a_{l + 1}|, |a_{l + 3} - a_{l + 2}|, \ldots, |a_r - a_{r - 1}|) \\
\gcd(a_{r + 1}, \ldots, a_n)
$$

其中第一项与第四项均可以用前后缀维护。不妨枚举 $l$，考虑 $r$。

考虑最后一项公因数，我们知道随着 $r$ 变化后缀最大公约数的变化大约在对数级别。考虑每个后缀最大公约数相同的区间，则第四项固定，要使此时答案最大，那么就应使第三项尽可能大，也就是说，令第三项项数尽可能少，换句话说，只要令 $r$ 尽可能小即可。所以我们每次取 $r$ 为使后缀产生变化的值，统计答案即可得出。

### 参考代码

```cpp
#include <iostream>
#include <cstring>
using namespace std;

const long long gcd(const long long &a, const long long &b)
{
    if (a == 0) return b;
    if (b == 0) return a;
    return gcd(b, a % b);
}

template <typename T, typename ...Args>
const long long gcd(const T &a, const Args& ...args)
{
    if (sizeof...(args) == 0) return a;
    return gcd(a, gcd(args...));
}

const int MAXN = 3e5 + 10;
long long a[MAXN];
int n;
long long k;
long long prefix[MAXN], suffix[MAXN];
int Next[MAXN];

int main()
{
#ifndef ONLINE_JUDGE
    freopen("./in", "r", stdin);
#endif
    ios_base::sync_with_stdio(false);
    int t;
    cin >> t;
    while (t--) {
        cin >> n >> k;
        for (int i = 1; i <= n; i++) {
            cin >> a[i];
        }

        prefix[1] = a[1];
        for (int i = 2, p = 1; i <= n; i++) {
            prefix[i] = gcd(prefix[i - 1], a[i]);
            if (prefix[i] != prefix[i - 1]) {
                Next[p] = i;
                p = i;
            }
        }
        
        suffix[n + 1] = 0;
        suffix[n] = a[n];
        for (int i = n - 1; i >= 1; i--) {
            suffix[i] = gcd(a[i], suffix[i + 1]);
        }

        long long ans = 0;
        for (int l = 1; l; l = Next[l]) {
            ans = max(ans, gcd(prefix[l - 1], a[l] + k, suffix[l + 1]));
            long long g = 0;
            for (int r = l + 1; r <= n; r++) {
                g = gcd(g, abs(a[r - 1] - a[r]));
                ans = max(ans, gcd(prefix[l - 1], g, a[r] + k, suffix[r + 1]));
            }
        }

        cout << ans << endl;

        memset(Next + 1, 0, sizeof(int) * n);
        memset(a + 1, 0, sizeof(long long) * n);
        memset(prefix + 1, 0, sizeof(long long) * n);
        memset(suffix + 1, 0, sizeof(long long) * (n + 1));
    }
    
    return 0;
}
```
