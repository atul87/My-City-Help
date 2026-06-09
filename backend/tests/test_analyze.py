from conftest import register_user


def test_analyze_requires_description(client):
    response = client.post('/api/reports/analyze', json={'description': 'hi'})
    assert response.status_code == 400


def test_analyze_keyword_category_and_priority(client):
    response = client.post('/api/reports/analyze', json={
        'description': 'Urgent pothole on main road causing accidents',
        'latitude': 26.4499,
        'longitude': 80.3319,
    })
    assert response.status_code == 200
    data = response.get_json()
    assert data['suggested_category']['id'] == 1
    assert data['suggested_priority'] in {'High', 'Critical', 'Medium'}
    assert 'nearby_reports' in data
    assert 'duplicates' in data
    assert data['ai_source'] in {'keywords', 'gemini'}


def test_analyze_garbage_category(client):
    response = client.post('/api/reports/analyze', json={
        'description': 'Garbage has not been collected for two weeks near park',
    })
    assert response.status_code == 200
    cat = response.get_json()['suggested_category']
    assert cat and cat['id'] == 2
