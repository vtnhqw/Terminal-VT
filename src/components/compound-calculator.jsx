import { useState } from "react";
import {
  ChartArea,
  Info,
  RotateCcw,
  SlidersHorizontal,
  Table2,
  TrendingUp,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { GrowthChart, GrowthTable, Breakdown, duration } from "./growth-chart";
import { projectGrowth } from "@/lib/compound-interest";

const defaults = {
  initial: "10000",
  deposit: "500",
  rate: "10",
  frequency: "12",
  years: "20",
  months: "0",
};
const frequencies = {
  1: "Yearly",
  2: "Twice a year",
  4: "Quarterly",
  12: "Monthly",
  365: "Daily",
};
const currencies = {
  USD: { symbol: "$", name: "US dollar" },
  MYR: { symbol: "RM", name: "Malaysian ringgit" },
  EUR: { symbol: "€", name: "Euro" },
  GBP: { symbol: "£", name: "British pound" },
  SGD: { symbol: "S$", name: "Singapore dollar" },
  INR: { symbol: "₹", name: "Indian rupee" },
  CAD: { symbol: "C$", name: "Canadian dollar" },
  AUD: { symbol: "A$", name: "Australian dollar" },
};

function moneyFormatter(currency, options) {
  const format = new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
    currencyDisplay: "narrowSymbol",
    ...options,
  });
  // Narrow symbols collapse USD, SGD, CAD and AUD to the same dollar sign.
  return (amount) => format.formatToParts(amount)
    .map(({ type, value }) => type === "currency" ? currencies[currency].symbol : value)
    .join("");
}

function CurrencyPicker({ value, onChange }) {
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger
        aria-label="Currency"
        className="gap-2.5 rounded-lg bg-card pr-2.5 pl-2 font-semibold data-[size=default]:h-10"
      >
        <span aria-hidden className="grid size-6 place-items-center rounded-md bg-blue-500/10 text-xs text-blue-700 max-[375px]:hidden dark:text-blue-300">
          {currencies[value].symbol}
        </span>
        <SelectValue>{value}</SelectValue>
      </SelectTrigger>
      <SelectContent align="end" className="w-64 max-w-(--radix-select-content-available-width)">
        {Object.entries(currencies).map(([code, { name, symbol }]) => (
          <SelectItem key={code} value={code} textValue={code} className="py-2 pl-2">
            <span aria-hidden className="grid size-7 shrink-0 place-items-center rounded-md bg-foreground/5 text-xs font-semibold">
              {symbol}
            </span>
            <span className="w-9 font-semibold">{code}</span>
            <span className="text-[13px] text-muted-foreground">{name}</span>
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

function AmountField({
  id,
  label,
  prefix,
  suffix,
  value,
  onChange,
  error,
  integer,
}) {
  return (
    <div className="grid min-w-0 content-start gap-2.5">
      <Label htmlFor={id}>{label}</Label>
      <div className="relative">
        {prefix && (
          <span
            aria-hidden
            className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-sm text-muted-foreground"
          >
            {prefix}
          </span>
        )}
        <Input
          className={`h-11 bg-background/60 font-medium tabular-nums hover:border-foreground/30 focus-visible:border-blue-500 focus-visible:ring-blue-500/15 md:text-[15px] ${prefix ? "pl-10" : ""} ${suffix ? "pr-10" : ""}`}
          id={id}
          placeholder={id === "deposit" ? "0" : undefined}
          inputMode={integer ? "numeric" : "decimal"}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          aria-invalid={!!error}
          aria-describedby={error ? id + "-error" : undefined}
        />
        {suffix && (
          <span
            aria-hidden
            className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-sm text-muted-foreground"
          >
            {suffix}
          </span>
        )}
      </div>
      {error && (
        <p className="text-xs text-destructive" id={id + "-error"}>
          {error}
        </p>
      )}
    </div>
  );
}

function validate(fields) {
  const errors = {};
  for (const key of ["initial", "deposit", "rate"]) {
    if (key === "deposit" && fields[key] === "") continue;
    const limit = key === "rate" ? 100 : 1_000_000_000;
    if (
      !/^(?:\d+\.?\d*|\.\d+)$/.test(fields[key]) ||
      Number(fields[key]) > limit
    )
      errors[key] =
        `Enter a number from 0 to ${limit.toLocaleString("en-US")}.`;
  }
  for (const [key, limit] of [
    ["years", 100],
    ["months", 11],
  ]) {
    if (!/^\d+$/.test(fields[key]) || Number(fields[key]) > limit)
      errors[key] = `Use whole numbers from 0 to ${limit}.`;
  }
  if (Number(fields.years) === 0 && Number(fields.months) === 0)
    errors.months = "Enter at least one month.";
  return errors;
}

export default function CompoundCalculator() {
  const [fields, setFields] = useState(defaults);
  const [currency, setCurrency] = useState("USD");
  const errors = validate(fields);
  const money = moneyFormatter(currency);
  const compactMoney = moneyFormatter(currency, {
    notation: "compact",
    maximumSignificantDigits: 3,
  });
  const rows = Object.keys(errors).length
    ? null
    : projectGrowth({
        initial: Number(fields.initial),
        deposit: Number(fields.deposit),
        rate: Number(fields.rate),
        frequency: Number(fields.frequency),
        months: Number(fields.years) * 12 + Number(fields.months),
      });
  const last = rows?.at(-1);
  function field(key) {
    return {
      id: key,
      value: fields[key],
      error: errors[key],
      onChange: (value) =>
        setFields((previous) => ({ ...previous, [key]: value })),
    };
  }

  return (
    <div className="space-y-5 py-6 sm:space-y-7 sm:py-9">
      <header className="grid grid-cols-[1fr_auto] items-center gap-x-3 gap-y-2">
        <h1 className="page-title max-[375px]:text-xl max-sm:text-2xl sm:text-3xl md:text-4xl">
          Compound interest calculator
        </h1>
        <CurrencyPicker value={currency} onChange={setCurrency} />
        <p className="col-span-2 text-sm text-muted-foreground sm:text-base">
          See how your contributions and reinvested interest grow over time.
        </p>
      </header>
      <div className="grid gap-5 lg:grid-cols-[minmax(310px,30%)_minmax(0,1fr)]">
        <Card className="min-w-0 gap-5 bg-muted/45 shadow-xs dark:bg-card">
          <CardHeader className="flex items-center justify-between px-5 sm:px-6">
            <CardTitle>
              <h2 className="flex items-center gap-2.5">
                <SlidersHorizontal className="size-4 text-blue-600 dark:text-blue-400" />
                Investment details
              </h2>
            </CardTitle>
            <Button
              size="sm"
              variant="ghost"
              className="-mr-2 text-muted-foreground"
              onClick={() => setFields(defaults)}
            >
              <RotateCcw className="size-3.5" /> Reset
            </Button>
          </CardHeader>
          <CardContent className="grid flex-1 content-between gap-5 px-5 sm:grid-cols-2 sm:px-6 lg:grid-cols-1">
            <AmountField
              {...field("initial")}
              label="Initial investment"
              prefix={currencies[currency].symbol}
            />
            <AmountField
              {...field("deposit")}
              label="Monthly contribution"
              prefix={currencies[currency].symbol}
            />
            <AmountField
              {...field("rate")}
              label="Annual interest rate"
              suffix="%"
            />
            <div className="grid content-start gap-2.5">
              <Label htmlFor="frequency">Compounding frequency</Label>
              <Select
                value={fields.frequency}
                onValueChange={field("frequency").onChange}
              >
                <SelectTrigger
                  className="w-full bg-background/60 font-medium data-[size=default]:h-11"
                  id="frequency"
                >
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {Object.entries(frequencies).map(([value, name]) => (
                    <SelectItem key={value} value={value}>
                      {name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-4 sm:col-span-2 lg:col-span-1">
              <AmountField {...field("years")} label="Years" integer />
              <AmountField {...field("months")} label="Months" integer />
            </div>
          </CardContent>
        </Card>
        <Card className="min-w-0 bg-linear-to-b from-blue-500/5 to-transparent to-50% shadow-xs">
          <CardContent className="flex flex-1 flex-col px-5 sm:px-6">
            <Tabs defaultValue="chart" className="flex-1 gap-5">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div
                  aria-live="polite"
                  aria-atomic
                  className="min-w-0 space-y-1.5"
                >
                  <h2 className="text-sm font-medium text-muted-foreground">
                    Projected balance{last && ` after ${duration(last.month)}`}
                  </h2>
                  {last && (
                    <>
                      <p className="text-3xl font-semibold tracking-tight tabular-nums [overflow-wrap:anywhere] sm:text-[2.5rem] sm:leading-tight">
                        {money(last.balance)}
                      </p>
                      <p className="flex flex-wrap items-center gap-1.5 text-sm text-muted-foreground">
                        <span className="bid-text inline-flex items-center gap-1.5 rounded-md bg-emerald-500/10 px-2 py-1 font-medium tabular-nums [overflow-wrap:anywhere]">
                          <TrendingUp className="size-4 shrink-0" />
                          {money(last.simple + last.compound)}
                        </span>
                        total interest
                      </p>
                    </>
                  )}
                </div>
                <TabsList aria-label="Projection view" className="w-full sm:w-fit">
                  <TabsTrigger value="chart">
                    <ChartArea />
                    Chart
                  </TabsTrigger>
                  <TabsTrigger value="table">
                    <Table2 />
                    Table
                  </TabsTrigger>
                </TabsList>
              </div>
              {last ? (
                <>
                  <TabsContent value="chart" className="flex items-center">
                    <GrowthChart
                      rows={rows}
                      money={money}
                      compactMoney={compactMoney}
                    />
                  </TabsContent>
                  <TabsContent value="table" className="min-w-0">
                    <GrowthTable rows={rows} money={money} />
                  </TabsContent>
                  <Breakdown last={last} money={money} />
                </>
              ) : (
                <p
                  role="status"
                  className="m-auto py-12 text-center text-sm text-muted-foreground"
                >
                  Check the highlighted fields to see your projection.
                </p>
              )}
            </Tabs>
          </CardContent>
        </Card>
      </div>
      <p className="flex items-start gap-2.5 text-[13px] leading-relaxed text-muted-foreground">
        <Info aria-hidden className="mt-0.5 size-4 shrink-0" />
        Estimates assume a fixed annual rate and month-end contributions.
        Interest accrues throughout each period and is reinvested at the
        selected frequency. Daily compounding assumes 365 days per year. Fees,
        taxes and inflation are excluded.
      </p>
    </div>
  );
}
