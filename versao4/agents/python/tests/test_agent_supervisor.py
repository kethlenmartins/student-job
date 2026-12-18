import unittest
from unittest.mock import patch

from student_job_agent.cli import effective_slots, renew_lease


class AgentSupervisorTest(unittest.TestCase):
    def test_browser_collection_is_serialized_until_profiles_are_isolated(self):
        self.assertEqual(effective_slots(4, ["collect", "enrich"]), 1)
        self.assertEqual(effective_slots(3, ["enrich"]), 3)

    def test_lease_renewal_uses_agent_endpoint_and_token(self):
        claim = {"attempt_id": "attempt-1", "lease_token": "synthetic-lease"}
        with patch("student_job_agent.cli.post", return_value={"lease_expires_at": "later"}) as request:
            self.assertTrue(renew_lease("http://worker", "synthetic-agent", claim))
        request.assert_called_once_with(
            "http://worker/api/v1/agents/claims/attempt-1/heartbeat",
            "synthetic-agent",
            {"lease_token": "synthetic-lease"},
        )

    def test_api_error_is_treated_as_transient_while_unauthorized_is_fenced(self):
        from urllib.error import HTTPError
        claim = {"attempt_id": "a", "lease_token": "l"}
        with patch("student_job_agent.cli.post", side_effect=HTTPError("url", 503, "busy", {}, None)):
            self.assertIsNone(renew_lease("http://worker", "agent", claim))
        with patch("student_job_agent.cli.post", side_effect=HTTPError("url", 409, "expired", {}, None)):
            self.assertFalse(renew_lease("http://worker", "agent", claim))


if __name__ == "__main__":
    unittest.main()
