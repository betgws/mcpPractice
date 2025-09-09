#!/usr/bin/env node
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import fetch from "node-fetch";
import { z } from "zod";

const server = new McpServer({
  name: "stock-mcp-server",
  version: "1.0.0",
});

const API_KEY = process.env.ALPHA_KEY || "X6H22O7J01H6GILI";
const BASE_URL = "https://www.alphavantage.co/query";

// 주가 조회 함수
async function getStockPrice(symbol) {
  const res = await fetch(
    `${BASE_URL}?function=GLOBAL_QUOTE&symbol=${encodeURIComponent(
      symbol
    )}&apikey=${API_KEY}`
  );
  return await res.json();
}

// MCP 툴 등록 (텍스트 응답)
server.registerTool(
  "get_stock_price",
  {
    title: "Get Stock Price",
    description:
      "Get the latest stock price for a given symbol (e.g., AAPL, TSLA, MSFT)",
    inputSchema: {
      symbol: z.string().describe("Stock symbol (ticker)"),
    },
  },
  async ({ symbol }) => {
    const data = await getStockPrice(symbol);
    const quote = data["Global Quote"];
    if (!quote || !quote["05. price"]) {
      return {
        content: [
          {
            type: "text",
            text: `⚠️ ${symbol} 주가 정보를 가져올 수 없습니다.`,
          },
        ],
      };
    }

    const price = quote["05. price"];
    const change = quote["10. change percent"];

    return {
      content: [
        {
          type: "text",
          text: `📈 ${symbol} 현재가: ${price} (전일 대비 ${change})`,
        },
      ],
    };
  }
);

async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
}

main().catch((err) => {
  console.error("Server error:", err);
  process.exit(1);
});
