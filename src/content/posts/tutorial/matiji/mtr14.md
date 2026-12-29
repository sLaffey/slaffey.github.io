---
title: "码蹄周赛第 14 场（提高组）题解"
date: 2025-03-31
updated: 2025-06-08
category: tutorial
tags: ["geometry", "math", "simulation"]
description: "码蹄周赛第 14 场（提高组）题解，包含花园浇水、矩阵翻转、整数三角形与流星四道题的推导与实现。"
---
## 花园浇水

$n$ 的范围很小，直接枚举中间最高点的坐标，向两边扩展即可。

```cpp
#include <iostream>
using namespace std;

const int MAXN = 1e3 + 10;
int a[MAXN];

int main()
{
#ifndef ONLINE_JUDGE
    freopen("./in", "r", stdin);
#endif
    ios_base::sync_with_stdio(false);
    int n;
    cin >> n;
    for (int i = 1; i <= n; i++) {
        cin >> a[i];
    }
    
    int ans = 0;
    for (int i = 1; i <= n; i++) {
        int l = i, r = i;
        while (a[l - 1] <= a[l] && l > 1) l--;
        while (a[r + 1] <= a[r] && r < n) r++;
        ans = max(ans, r - l + 1);
    }

    cout << ans << endl;
    return 0;
}
```

## 矩阵翻转

### 解题思路

结论题，将 `o` 视为 $0$，将 `X` 视为 $1$，在按行按列异或得到的数字中分别统计 $1$ 的个数取最大即得到答案。以下给出证明。

按照上述规则将给出的图案转换成 $01$ 矩阵后，不难发现每次操作相当于用矩阵 $\begin{bmatrix} 1 &1 \\ 1 &1 \end{bmatrix}$ 异或某一个位置。

首先可以注意到，求最少改变多少个位置让问题有解，可以等价为求进行若干次操作后，矩阵中可以得到的最少的 $1$ 的个数是多少。

考虑原矩阵分别按行按列异或得到的两个异或和，不难发现，每次操作均不会改变这两个异或和。因此我们可以断定进行任意多的操作后，对于按行异或和中的每一个 $1$，在原矩阵对应的列中必然有至少一个 $1$。类似地，对于按列异或和中的每一个 $1$，在原矩阵对应的行中必然有至少一个 $1$。于是要得到最少的 $1$ 的个数，可以对于按行/列异或和中每一个 $1$，寻找按列/行异或和中的另一个 $1$，并在原矩阵中由此确定的位置改为 $1$，其它的地方均为 $0$。语言组织不甚连贯，可以看图形象理解。

$$
\begin{matrix}
&0 &\ldots &0 &\ldots &0 &0 \\
&\vdots &\ddots &\vdots &\ddots &0 &0 \\
&0 &\ldots &1 &\ldots &0 &1 \\
&0 &\ldots &0 &\ldots &0 &0 \\
&\vdots &\ddots &\vdots &\ddots &0 &0 \\
&0 &\ldots &0 &\ldots &0 &0 \\
&0 &0 &1 &0 &0
\end{matrix}
$$

最下侧为按行异或和，最右侧为按列异或和。形式化地，分别记为 $S, T$。于是当且仅当 $T(i) = 1$ 且 $S(j) = 1$ 时，令原矩阵的元素 $M(i, j) = 1$，此时得到的 $1$ 的个数是最少的。也就是一开始给出的答案。

除了直接异或，也有其它的方法可以得到按行按列的异或和。我们按顺序遍历这个矩阵，对于每个的 $1$ 进行一次操作使它变为 $0$，并扩展矩阵边界防止出现不合法操作，那么最终会得到一个除了右边界与下边界都为 $0$ 的扩展矩阵。由于异或和不改变而其它地方都是 $0$，因此下边界和右边界即为按行和按列的异或和。

- Todo：证明对原矩阵直接遍历操作，统计边界取最大也能得到正确答案。

### 参考代码

```cpp
#include <iostream>
using namespace std;

const int MAXN = 810;
bool g[MAXN][MAXN];

int main()
{
#ifndef ONLINE_JUDGE
    freopen("./in", "r", stdin);
#endif
    ios_base::sync_with_stdio(false);
    int n, m;
    cin >> n >> m;
    for (int i = 1; i <= n; i++) {
        for (int j = 1; j <= m; j++) {
            char c;
            cin >> c;
            g[i][j] = (c == 'X');
        }
    }
    int ans = 0;
    for (int i = 1; i <= n; i++) {
        bool t = false;
        for (int j = 1; j <= m; j++) {
            t ^= g[i][j];
        }
        ans += t;
    }
    int ans2 = 0;
    for (int j = 1; j <= m; j++) {
        bool t = false;
        for (int i = 1; i <= n; i++) {
            t ^= g[i][j];
        }
        ans2 += t;
    }
    cout << max(ans, ans2) << endl;
    return 0;
}
```

## 整数三角形

### 题目大意

给 $n$ 个二维整数点，求任取三个点计算得到的三角形面积为整数的概率，对 $998244353$ 取模，共线视为面积为 $0$。

### 解题思路

任取三个点 $A, B, C$，记 $s = \overrightarrow{AB}, t = \overrightarrow{AC}$，于是题目条件也即 $| \vec{s} \times \vec{t} \ |$ 为偶数。而 $| \vec{s} \times \vec{t} \ |$ 的奇偶性取决于三点坐标的奇偶性。根据横纵坐标的奇偶性可以将点分为四类。于是事先维护四类点的个数，并暴力枚举三角形三个顶点分类的所有组合，就可以统计出符合条件的所有情况数。记为 $s$，那么题目所求即为 $c \equiv s \times \binom{n}{3}^{-1} \pmod p$，其中 $p = 998244353$，可以求逆元解决。

### 参考代码

```cpp
#include <iostream>
using namespace std;

const int MAXN = 1e5 + 10, MOD = 998244353;
int sum[5];
int n;

long long power(long long a, int b)
{
    long long base = a % MOD, ans = 1;
    while (b) {
        if (b & 1) {
            ans = (ans * base) % MOD;
        }
        base = (base * base) % MOD;
        b >>= 1;
    }
    return ans;
}

struct Point {
    int x, y;
    const Point operator - (const Point &a) const {
        return {x - a.x, y - a.y};
    }
    const long long operator ^ (const Point &a) const {
        return x * a.y - a.x * y;
    }
} p[4] = {{0, 0}, {0, 1}, {1, 0}, {1, 1}};

int cnt[4];
int typ[3];
long long ans = 0;

void dfs(int x)
{
    if (x == 3) {
        if (((p[typ[2]] - p[typ[0]]) ^ (p[typ[1]] - p[typ[0]])) % 2 == 0) {
            long long mul = 1;
            for (int i = 0; i < 4; i++) {
                for (int j = 1; j <= cnt[i]; j++) {
                    mul = mul * (sum[i] - j + 1) % MOD;
                    mul = mul * power(j, MOD - 2) % MOD;
                }
            }
            ans = (ans + mul) % MOD;
        }
        return;
    }
    for (int i = (x > 0 ? typ[x - 1] : 0); i < 4; i++) {
        if (cnt[i] >= sum[i]) continue;
        cnt[i]++;
        typ[x] = i;
        dfs(x + 1);
        cnt[i]--;
    }
}

int main()
{
#ifndef ONLINE_JUDGE
    freopen("./in", "r", stdin);
#endif
    ios_base::sync_with_stdio(false);
    cin >> n;
    for (int i = 1; i <= n; i++) {
        long long x, y;
        cin >> x >> y;
        x = (x & 1);
        y = (y & 1);
        if (x == 0 && y == 0) sum[0]++;
        else if (x == 0 && y == 1) sum[1]++;
        else if (x == 1 && y == 0) sum[2]++;
        else if (x == 1 && y == 1) sum[3]++;
    }
    dfs(0);
    ans = (ans * 6) % MOD;
    ans = (ans * power(((long long) n * (n - 1) % MOD) * (n - 2) % MOD, MOD - 2)) % MOD;
    cout << ans << endl;
    return 0;
}
```

## 流星

### 题目大意

求空间任意两条直线的距离。

### 解题思路

对于两条异面直线，设两直线上分别任取一点得到向量为 $\vec{r}$，两直线方向向量分别为 $\vec{s}$，$\vec{t}$。则直线距离可以表示为 $\vec{r}$ 在 $\vec{s} \times \vec{t}$ 上的投影。~~请忽略下面考场代码用的混合积~~

对于同一平面的直线，距离用 $\vec{s}$ 或 $\vec{t}$ 与 $\vec{r}$ 围成的平行四边形面积表示。

### 参考代码

```cpp
#include <iostream>
#include <cmath>
#include <iomanip>
using namespace std;

struct Point {
    long double x, y, z;

    const Point operator ^ (const Point &a) const {
        return {y * a.z - a.y * z, a.x * z - x * a.z, x * a.y - a.x * y};
    }

    const Point operator - (const Point &a) const {
        return {x - a.x, y - a.y, z - a.z};
    }

    const double Module() const {
        return sqrt(x * x + y * y + z * z);
    }

    friend istream& operator >> (istream& is, Point &a) {
        is >> a.x >> a.y >> a.z;
        return is;
    }
};

const long double MixMul(const Point &a, const Point &b, const Point &c)
{
    return a.x * (b.y * c.z - c.y * b.z) - a.y * (b.x * c.z - c.x * b.z) + a.z * (b.x * c.y - c.x * b.y);
}

int main()
{
#ifndef ONLINE_JUDGE
    freopen("./in", "r", stdin);
#endif
    ios_base::sync_with_stdio(false);
    int t;
    cin >> t;
    while (t--) {
        Point a, b, c, d;
        cin >> a >> b >> c >> d;
        Point r = c - a, s = b - a, t = d - c;
        cout << fixed << setprecision(3);
        long double m = MixMul(r, s, t);
        if (m == 0) {
            cout << abs((r ^ s).Module() / s.Module()) << endl;
        }
        else cout << abs(MixMul(r, s, t) / (s ^ t).Module()) << endl;
    }
    return 0;
}
```
